import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client, { connectToDatabase } from "@/lib/db";
import { recordTreasuryEntry } from "@/lib/treasury";
import {
  buildCustomerAccountOwnershipFilter,
  verifyCustomerBankingEligibility,
} from "@/lib/customer-eligibility";

const REPAYMENT_START_DAY = 1;
const REPAYMENT_END_DAY = 10;

function getBangladeshDateParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  monthKey: string;
} {
  const dateString = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [yearStr, monthStr, dayStr] = dateString.split("-");
  return {
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
    monthKey: `${yearStr}-${monthStr}`,
  };
}

function checkRepaymentWindow(now: Date = new Date()): {
  isOpen: boolean;
  message: string;
  monthKey: string;
} {
  const {
    year,
    month,
    day: dayOfMonth,
    monthKey,
  } = getBangladeshDateParts(now);
  if (dayOfMonth >= REPAYMENT_START_DAY && dayOfMonth <= REPAYMENT_END_DAY) {
    return {
      isOpen: true,
      message: "Repayment window is open.",
      monthKey,
    };
  }

  const nextWindowDate =
    dayOfMonth < REPAYMENT_START_DAY
      ? new Date(Date.UTC(year, month - 1, REPAYMENT_START_DAY))
      : new Date(Date.UTC(year, month, REPAYMENT_START_DAY));

  const formattedNextDate = nextWindowDate.toLocaleDateString("en-BD", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return {
    isOpen: false,
    message: `Loan installments can only be paid between the ${REPAYMENT_START_DAY}st and ${REPAYMENT_END_DAY}th of each month. Next repayment window opens on ${formattedNextDate}.`,
    monthKey,
  };
}

function generateRepaymentTxnId(): string {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  return `TXN-RP-${randomDigits}`;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => ({}));

    // Enforce monthly installment payment window (1st - 10th of each month in Asia/Dhaka)
    // In production, always use the actual server date and ignore simulatedDate.
    const isProduction = process.env.NODE_ENV === "production";
    let now = new Date();

    if (
      !isProduction &&
      body?.simulatedDate !== undefined &&
      body?.simulatedDate !== null
    ) {
      const simInput =
        typeof body.simulatedDate === "string"
          ? body.simulatedDate.trim()
          : body.simulatedDate;
      const parsedDate =
        typeof simInput === "string" || typeof simInput === "number"
          ? new Date(simInput)
          : new Date(NaN);

      if (simInput === "" || Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid simulatedDate format." },
          { status: 400 },
        );
      }
      now = parsedDate;
    }

    const repaymentWindow = checkRepaymentWindow(now);
    if (!repaymentWindow.isOpen) {
      return NextResponse.json(
        { success: false, message: repaymentWindow.message },
        { status: 400 },
      );
    }

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid loan ID." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const eligibility = await verifyCustomerBankingEligibility(db, session.user);
    if (!eligibility.ok) {
      return NextResponse.json(
        { success: false, message: eligibility.message },
        { status: eligibility.status },
      );
    }

    const loansCollection = db.collection("loans");

    const loanDoc = await loansCollection.findOne({ _id: new ObjectId(id) });
    if (!loanDoc) {
      return NextResponse.json(
        { success: false, message: "Loan not found." },
        { status: 404 },
      );
    }

    const userId = String(session.user.id ?? "").trim();
    const userEmail = String(session.user.email ?? "")
      .trim()
      .toLowerCase();
    const loanCustomerId = String(loanDoc.customerId ?? "").trim();
    const loanCustomerEmail = String(loanDoc.customerEmail ?? "")
      .trim()
      .toLowerCase();

    // Ownership is by authenticated user id. Email only applies to legacy
    // loans that carry no customer id, never to a loan owned by another user.
    const hasLoanOwnerId = Boolean(loanCustomerId);
    const isOwner =
      (Boolean(userId) && hasLoanOwnerId && userId === loanCustomerId) ||
      (Boolean(userEmail) &&
        !hasLoanOwnerId &&
        Boolean(loanCustomerEmail) &&
        userEmail === loanCustomerEmail);

    if (!isOwner) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: You can only repay your own loan.",
        },
        { status: 403 },
      );
    }

    const status = String(loanDoc.status ?? "");
    if (status !== "Active" && status !== "Approved") {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot repay a loan with status "${status}". Only Active loans can be repaid.`,
        },
        { status: 400 },
      );
    }

    const currentRemaining = Number(
      loanDoc.remainingBalance ??
        loanDoc.totalPayable ??
        loanDoc.requestedAmount ??
        0,
    );

    if (currentRemaining <= 0) {
      return NextResponse.json(
        { success: false, message: "This loan is already fully paid." },
        { status: 400 },
      );
    }

    const defaultInstallment =
      Number(loanDoc.monthlyInstallment ?? 0) > 0
        ? Math.min(Number(loanDoc.monthlyInstallment), currentRemaining)
        : currentRemaining;

    const requestedPay =
      body?.amount !== undefined && body?.amount !== null && body?.amount !== ""
        ? Number(body.amount)
        : defaultInstallment;

    if (Number.isNaN(requestedPay) || requestedPay <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid repayment amount." },
        { status: 400 },
      );
    }

    const payAmount = Number(
      Math.min(requestedPay, currentRemaining).toFixed(2),
    );
    const principalTotal = Number(
      loanDoc.requestedAmount ?? loanDoc.totalPayable ?? currentRemaining,
    );
    const totalPayable = Number(
      loanDoc.totalPayable ?? principalTotal,
    );
    const totalInterest = Number(
      Math.max(0, totalPayable - principalTotal).toFixed(2),
    );
    const durationMonths = Math.max(
      1,
      Math.trunc(Number(loanDoc.durationMonths ?? 1)) || 1,
    );
    const paidInstallments = Math.max(
      0,
      Math.trunc(Number(loanDoc.paidInstallments ?? 0)) || 0,
    );
    const monthlyInterest = Number(
      (totalInterest / durationMonths).toFixed(2),
    );
    const remainingInterest = Number(
      Math.max(
        0,
        Number(
          loanDoc.remainingInterest ??
            totalInterest - monthlyInterest * paidInstallments,
        ),
      ).toFixed(2),
    );
    const remainingPrincipal = Number(
      Math.max(
        0,
        Number(loanDoc.remainingPrincipal ?? currentRemaining - remainingInterest),
      ).toFixed(2),
    );
    const interestPortion = Number(
      Math.min(
        payAmount,
        payAmount >= currentRemaining - 0.001
          ? remainingInterest
          : Math.min(monthlyInterest, remainingInterest),
      ).toFixed(2),
    );
    const principalPortion = Number(
      (payAmount - interestPortion).toFixed(2),
    );

    const accountOwnershipFilter = buildCustomerAccountOwnershipFilter(
      userId,
      userEmail,
    );
    const customerAccount = await db
      .collection("accounts")
      .findOne(accountOwnershipFilter);

    if (!customerAccount) {
      return NextResponse.json(
        {
          success: false,
          message: "No bank account found to pay the loan installment.",
        },
        { status: 404 },
      );
    }

    if (String(customerAccount.status ?? "Active") !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Your bank account is not Active for repayment.",
        },
        { status: 400 },
      );
    }

    const minBalance = Number(customerAccount.minBalance ?? 0);
    const currentMonthKey = repaymentWindow.monthKey;
    const repaymentPeriod = String(body?.installmentMonth ?? currentMonthKey).trim();
    const idempotencyKey = String(body?.idempotencyKey ?? "").trim();

    interface IRepaymentResponseData {
      id: string;
      status: string;
      paidAmount: number;
      remainingBalance: number;
      transactionId: string;
    }

    // ACID Transaction for atomic debit, loan deduction, and ledger logging
    const mongoSession = client.startSession();
    try {
      let repaymentResponseData: IRepaymentResponseData | null = null;

      await mongoSession.withTransaction(async () => {
        // Step A: Persistent idempotency check (if client provided an idempotency key)
        if (idempotencyKey) {
          const existingTxn = await db.collection("transactions").findOne(
            { idempotencyKey },
            { session: mongoSession },
          );
          if (existingTxn) {
            const freshLoan = await loansCollection.findOne(
              { _id: new ObjectId(id) },
              { session: mongoSession },
            );
            repaymentResponseData = {
              id,
              status: String(freshLoan?.status ?? "Active"),
              paidAmount: Number(existingTxn.amount ?? payAmount),
              remainingBalance: Number(freshLoan?.remainingBalance ?? 0),
              transactionId: String(existingTxn.transactionId),
            };
            return;
          }
        }

        // Step B: Debounce check for duplicate requests within last 2 seconds
        const debounceWindow = new Date(Date.now() - 2000).toISOString();
        const recentDuplicate = await db.collection("transactions").findOne(
          {
            loanId: id,
            type: "Loan Repayment",
            amount: payAmount,
            status: "Completed",
            createdAt: { $gte: debounceWindow },
          },
          { session: mongoSession },
        );
        if (recentDuplicate) {
          throw new Error(
            "DUPLICATE_SUBMISSION: A loan repayment was just processed. Please wait a moment.",
          );
        }

        // Step C: Atomically deduct installment amount from account
        // Enforces: balance >= payAmount + minBalance
        const minRequired = Number((payAmount + minBalance).toFixed(2));
        const nowIso = new Date().toISOString();

        const updateAccountResult = await db
          .collection("accounts")
          .findOneAndUpdate(
            {
              _id: customerAccount._id,
              status: "Active",
              balance: { $gte: minRequired },
            },
            {
              $inc: { balance: -payAmount },
              $set: { updatedAt: nowIso },
            },
            { session: mongoSession, returnDocument: "after" },
          );

        if (!updateAccountResult) {
          const currentAcc = await db.collection("accounts").findOne(
            { _id: customerAccount._id },
            { session: mongoSession },
          );
          if (!currentAcc) {
            throw new Error(
              "ACCOUNT_NOT_FOUND: No bank account found to pay the loan installment.",
            );
          }
          if (String(currentAcc.status ?? "Active") !== "Active") {
            throw new Error(
              "ACCOUNT_INACTIVE: Your bank account is not Active for repayment.",
            );
          }
          const accBal = Number(currentAcc.balance ?? 0);
          if (accBal < payAmount) {
            throw new Error(
              `INSUFFICIENT_BALANCE: Insufficient account balance (Available: ৳${accBal.toLocaleString("en-BD")}).`,
            );
          }
          throw new Error(
            `BREACH_MIN_BALANCE: Repayment would breach minimum required balance (৳${minBalance.toLocaleString("en-BD")}).`,
          );
        }

        // Step D: Atomically update loan state & decrement remainingBalance
        // Enforces: status is Active/Approved, remainingBalance >= payAmount, and monthly period not already paid
        const isFullPay = payAmount >= currentRemaining - 0.001;
        const nextLoanStatus = isFullPay ? "Completed" : "Active";

        const updateLoanResult = await loansCollection.findOneAndUpdate(
          {
            _id: new ObjectId(id),
            status: { $in: ["Active", "Approved"] },
            remainingBalance: { $gte: payAmount },
            lastRepaymentMonth: { $ne: repaymentPeriod },
          },
          isFullPay
            ? {
                $set: {
                  remainingBalance: 0,
                  remainingPrincipal: Number(
                    Math.max(0, remainingPrincipal - principalPortion).toFixed(2),
                  ),
                  remainingInterest: Number(
                    Math.max(0, remainingInterest - interestPortion).toFixed(2),
                  ),
                  status: "Completed",
                  lastRepaymentMonth: repaymentPeriod,
                  lastRepaymentAt: nowIso,
                  updatedAt: nowIso,
                },
                $inc: {
                  paidInstallments: 1,
                },
              }
            : {
                $inc: {
                  remainingBalance: -payAmount,
                  remainingPrincipal: -principalPortion,
                  remainingInterest: -interestPortion,
                  paidInstallments: 1,
                },
                $set: {
                  status: "Active",
                  lastRepaymentMonth: repaymentPeriod,
                  lastRepaymentAt: nowIso,
                  updatedAt: nowIso,
                },
              },
          { session: mongoSession, returnDocument: "after" },
        );

        if (!updateLoanResult) {
          const currentLoan = await loansCollection.findOne(
            { _id: new ObjectId(id) },
            { session: mongoSession },
          );
          if (!currentLoan) {
            throw new Error("LOAN_NOT_FOUND: Loan not found.");
          }
          if (
            String(currentLoan.status) === "Completed" ||
            Number(currentLoan.remainingBalance ?? 0) <= 0
          ) {
            throw new Error(
              "ALREADY_COMPLETED: This loan is already fully paid.",
            );
          }
          if (
            String(currentLoan.lastRepaymentMonth ?? "") === repaymentPeriod
          ) {
            throw new Error(
              "ALREADY_PAID_PERIOD: The monthly installment for this period has already been paid.",
            );
          }
          if (Number(currentLoan.remainingBalance ?? 0) < payAmount) {
            throw new Error(
              `EXCEEDS_REMAINING: Repayment amount exceeds remaining loan balance (Remaining: ৳${Number(currentLoan.remainingBalance).toLocaleString("en-BD")}).`,
            );
          }
          throw new Error(
            `LOAN_INACTIVE: Cannot repay a loan with status "${String(currentLoan.status)}". Only Active loans can be repaid.`,
          );
        }

        const nextRemainingBalance = Number(
          Number(updateLoanResult.remainingBalance).toFixed(2),
        );

        // Step E: Update user totalBalance
        if (loanCustomerId && ObjectId.isValid(loanCustomerId)) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(loanCustomerId) },
            {
              $inc: { totalBalance: -payAmount },
              $set: { updatedAt: nowIso },
            },
            { session: mongoSession },
          );
        }

        // Step F: Insert transaction record
        const transactionId = generateRepaymentTxnId();
        await db.collection("transactions").insertOne(
          {
            transactionId,
            ...(idempotencyKey ? { idempotencyKey } : {}),
            senderAccount: String(customerAccount.accountNumber ?? ""),
            senderAccountId: customerAccount._id.toString(),
            receiverAccount: "BANK-LOAN-COLLECTION",
            customerId: loanCustomerId,
            customerEmail: loanCustomerEmail,
            loanId: id,
            type: "Loan Repayment",
            amount: payAmount,
            principalAmount: principalPortion,
            interestRevenue: interestPortion,
            fee: 0,
            status: "Completed",
            paymentStatus: "On Time",
            description: `Loan installment repayment for ${String(loanDoc.loanType ?? "Loan")} (Loan ID: ${id})`,
            createdAt: nowIso,
          },
          { session: mongoSession },
        );

        // Step G: Record loan repayment in immutable Treasury ledger
        await recordTreasuryEntry(
          db,
          {
            entryType: "LOAN_REPAYMENT",
            amount: payAmount,
            description: `Loan installment repayment for ${String(loanDoc.loanType ?? "Loan")} (Loan ID: ${id})`,
            reference: transactionId,
            sourceTransactionId: transactionId,
            sourceKey: `LOAN_REPAYMENT:${transactionId}`,
            actorId: loanCustomerId,
            actorName: String(session.user?.name ?? loanCustomerEmail),
            actorEmail: loanCustomerEmail,
            actorRole: "customer",
            createdAt: nowIso,
          },
          mongoSession,
        );

        repaymentResponseData = {
          id,
          status: nextLoanStatus,
          paidAmount: payAmount,
          remainingBalance: nextRemainingBalance,
          transactionId,
        };
      });

      const finalData = repaymentResponseData as IRepaymentResponseData | null;
      return NextResponse.json(
        {
          success: true,
          message:
            finalData?.status === "Completed"
              ? `৳${payAmount.toLocaleString("en-BD")} paid. Loan is now fully Completed!`
              : `Installment of ৳${payAmount.toLocaleString("en-BD")} paid successfully.`,
          data: finalData,
        },
        { status: 200 },
      );
    } catch (txError: unknown) {
      const msg = (txError as Error)?.message || "";
      if (msg.startsWith("INSUFFICIENT_BALANCE:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("INSUFFICIENT_BALANCE: ", ""),
          },
          { status: 400 },
        );
      }
      if (msg.startsWith("BREACH_MIN_BALANCE:")) {
        return NextResponse.json(
          { success: false, message: msg.replace("BREACH_MIN_BALANCE: ", "") },
          { status: 400 },
        );
      }
      if (msg.startsWith("DUPLICATE_SUBMISSION:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("DUPLICATE_SUBMISSION: ", ""),
          },
          { status: 400 },
        );
      }
      if (msg.startsWith("ALREADY_PAID_PERIOD:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("ALREADY_PAID_PERIOD: ", ""),
          },
          { status: 400 },
        );
      }
      if (msg.startsWith("ALREADY_COMPLETED:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("ALREADY_COMPLETED: ", ""),
          },
          { status: 400 },
        );
      }
      if (
        msg.startsWith("EXCEEDS_REMAINING:") ||
        msg.startsWith("LOAN_INACTIVE:") ||
        msg.startsWith("ACCOUNT_INACTIVE:")
      ) {
        return NextResponse.json(
          { success: false, message: msg.split(": ")[1] },
          { status: 400 },
        );
      }
      if (
        msg.startsWith("LOAN_NOT_FOUND:") ||
        msg.startsWith("ACCOUNT_NOT_FOUND:")
      ) {
        return NextResponse.json(
          { success: false, message: msg.split(": ")[1] },
          { status: 404 },
        );
      }

      console.error(
        "POST /api/loans/[id]/repay transaction error:",
        txError,
      );
      return NextResponse.json(
        { success: false, message: "Failed to process loan repayment." },
        { status: 500 },
      );
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("POST /api/loans/[id]/repay error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process loan repayment." },
      { status: 500 },
    );
  }
}
