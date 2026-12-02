import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole, checkRole, isAdminOnly } from "@/lib/checkRole";
import { recordTreasuryEntry } from "@/lib/treasury";
import {
  calculateLoanSummary,
  getDefaultInterestRateByType,
} from "@/lib/loan.helper";

function generateTransactionId(): string {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  return `TXN-LN-${randomDigits}`;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid loan ID." },
        { status: 400 },
      );
    }

    const body = await req.json();
    const staffNotes =
      typeof body?.staffNotes === "string" ? body.staffNotes.trim() : undefined;
    const requestedStatus =
      typeof body?.status === "string" ? body.status.trim() : undefined;
    const rejectionReason =
      typeof body?.rejectionReason === "string"
        ? body.rejectionReason.trim()
        : undefined;
    const requestedAccountId =
      typeof body?.accountId === "string" ? body.accountId.trim() : "";

    const isAdminDecision =
      requestedStatus === "Approved" || requestedStatus === "Rejected";

    if (isAdminDecision) {
      const adminCheck = await checkAdminRole(
        "Unauthorized: Only Admin can approve or reject loan applications.",
      );
      if (!adminCheck.ok) return adminCheck.response;
    } else {
      const roleCheck = await checkRole(
        "Unauthorized: Only Admin or Bank Staff can update loan applications.",
      );
      if (!roleCheck.ok) return roleCheck.response;
    }

    const session = isAdminDecision
      ? (await checkAdminRole()).session
      : (await checkRole()).session;

    const sessionUserEmail = session?.user?.email ?? "";

    const db = await connectToDatabase();
    const loansCollection = db.collection("loans");
    const loanDoc = await loansCollection.findOne({ _id: new ObjectId(id) });

    if (!loanDoc) {
      return NextResponse.json(
        { success: false, message: "Loan application not found." },
        { status: 404 },
      );
    }

    const currentStatus = String(loanDoc.status ?? "Pending");
    if (
      currentStatus === "Approved" ||
      currentStatus === "Active" ||
      currentStatus === "Rejected" ||
      currentStatus === "Completed"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot modify a loan that is already ${currentStatus}.`,
        },
        { status: 409 },
      );
    }

    // Staff workflow: only add internal notes and forward to "Under Review"
    if (!isAdminDecision) {
      const userRole = session?.user?.role;
      if (!isAdminOnly(userRole)) {
        if (
          requestedStatus &&
          requestedStatus !== "Under Review" &&
          requestedStatus !== "Pending"
        ) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Bank Staff cannot approve or reject loans directly. Applications can only be forwarded for Admin review.",
            },
            { status: 403 },
          );
        }

        if (!staffNotes) {
          return NextResponse.json(
            {
              success: false,
              message: "Internal staff notes are required before forwarding.",
            },
            { status: 400 },
          );
        }
      }

      const staffUpdate: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
        status: "Under Review",
      };

      if (typeof staffNotes === "string") {
        staffUpdate.staffNotes = staffNotes;
        staffUpdate.reviewedBy = sessionUserEmail;
      }

      const updatedStaffLoan = await loansCollection.findOneAndUpdate(
        {
          _id: new ObjectId(id),
          status: { $in: ["Pending", "Under Review"] },
        },
        { $set: staffUpdate },
        { returnDocument: "after" },
      );

      if (!updatedStaffLoan) {
        const fresh = await loansCollection.findOne({ _id: new ObjectId(id) });
        return NextResponse.json(
          {
            success: false,
            message: `Cannot modify a loan that is already ${String(fresh?.status ?? "processed")}.`,
          },
          { status: 409 },
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Internal notes saved and loan forwarded to Admin.",
          data: {
            id: updatedStaffLoan._id.toString(),
            status: String(updatedStaffLoan.status ?? "Under Review"),
            staffNotes: String(updatedStaffLoan.staffNotes ?? ""),
          },
        },
        { status: 200 },
      );
    }

    // Admin workflow: Reject loan (with CAS status check & required rejection reason)
    if (requestedStatus === "Rejected") {
      if (!rejectionReason) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Rejection reason is required when rejecting a loan application.",
          },
          { status: 400 },
        );
      }

      const updatedRejected = await loansCollection.findOneAndUpdate(
        {
          _id: new ObjectId(id),
          status: { $in: ["Pending", "Under Review"] },
        },
        {
          $set: {
            status: "Rejected",
            rejectionReason: rejectionReason.slice(0, 300),
            reviewedByAdmin: sessionUserEmail,
            updatedAt: new Date().toISOString(),
          },
        },
        { returnDocument: "after" },
      );

      if (!updatedRejected) {
        const existing = await loansCollection.findOne({ _id: new ObjectId(id) });
        if (!existing) {
          return NextResponse.json(
            { success: false, message: "Loan application not found." },
            { status: 404 },
          );
        }
        return NextResponse.json(
          {
            success: false,
            message: `Cannot modify a loan that is already ${String(existing.status)}.`,
          },
          { status: 409 },
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Loan application rejected.",
          data: {
            id: updatedRejected._id.toString(),
            status: "Rejected",
          },
        },
        { status: 200 },
      );
    }

    // Admin workflow: Approve loan + disburse funds via ACID recorded transaction
    const loanAmount = Number(loanDoc.requestedAmount ?? 0);
    const customerId = String(loanDoc.customerId ?? "").trim();
    const customerEmail = String(loanDoc.customerEmail ?? "")
      .trim()
      .toLowerCase();

    if (loanAmount <= 0 || Number.isNaN(loanAmount)) {
      return NextResponse.json(
        { success: false, message: "Invalid loan amount for disbursement." },
        { status: 400 },
      );
    }

    if (!requestedAccountId || !ObjectId.isValid(requestedAccountId)) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid account selection is required for disbursement.",
        },
        { status: 400 },
      );
    }

    const accountFilters: Record<string, unknown>[] = [];
    if (customerId) {
      accountFilters.push({ customerId }, { ownerId: customerId });
      if (ObjectId.isValid(customerId)) {
        const customerObjectId = new ObjectId(customerId);
        accountFilters.push(
          { customerId: customerObjectId },
          { ownerId: customerObjectId },
        );
      }
    }
    if (customerEmail) {
      accountFilters.push({ ownerEmail: customerEmail });
    }

    const customerAccount =
      accountFilters.length > 0
        ? await db.collection("accounts").findOne({
            _id: new ObjectId(requestedAccountId),
            $or: accountFilters,
          })
        : null;

    if (!customerAccount) {
      return NextResponse.json(
        {
          success: false,
          message: "The selected account no longer matches this applicant.",
        },
        { status: 409 },
      );
    }

    if (String(customerAccount.status ?? "Active") !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Customer bank account is not Active for disbursement.",
        },
        { status: 400 },
      );
    }

    const durationMonths = Number(loanDoc.durationMonths ?? 12);
    const loanType = String(loanDoc.loanType ?? "");
    const interestRate =
      typeof loanDoc.interestRate === "number"
        ? loanDoc.interestRate
        : getDefaultInterestRateByType(loanType);

    const computedSummary = calculateLoanSummary({
      principal: loanAmount,
      annualInterestRate: interestRate,
      durationMonths,
    });

    const verifiedTotalPayable =
      typeof loanDoc.totalPayable === "number" && loanDoc.totalPayable > 0
        ? Number(Number(loanDoc.totalPayable).toFixed(2))
        : computedSummary.totalPayable;

    // Start MongoDB multi-document ACID transaction
    const mongoSession = client.startSession();
    try {
      let approvalResponse: {
        id: string;
        status: string;
        disbursedAmount: number;
        transactionId: string;
        accountId: string;
        accountNumber: string;
      } | null = null;

      await mongoSession.withTransaction(async () => {
        const nowIso = new Date().toISOString();
        const transactionId = generateTransactionId();

        // Step 1: Atomically transition loan from "Pending" or "Under Review" to "Active"
        // Guarded by status: only ONE concurrent approval or status transition can succeed!
        const updatedApproved = await loansCollection.findOneAndUpdate(
          {
            _id: new ObjectId(id),
            status: { $in: ["Pending", "Under Review"] },
          },
          {
            $set: {
              status: "Active",
              approvedAt: nowIso,
              reviewedByAdmin: sessionUserEmail,
              totalPayable: verifiedTotalPayable,
              remainingBalance: verifiedTotalPayable,
              remainingPrincipal: loanAmount,
              remainingInterest: Number(
                Math.max(0, verifiedTotalPayable - loanAmount).toFixed(2),
              ),
              disbursementTransactionId: transactionId,
              disbursementAccountId: customerAccount._id.toString(),
              disbursementAccountNumber: String(customerAccount.accountNumber ?? ""),
              updatedAt: nowIso,
            },
          },
          { session: mongoSession, returnDocument: "after" },
        );

        if (!updatedApproved) {
          const freshLoan = await loansCollection.findOne(
            { _id: new ObjectId(id) },
            { session: mongoSession },
          );
          if (!freshLoan) {
            throw new Error("NOT_FOUND: Loan application not found.");
          }
          throw new Error(
            `ALREADY_PROCESSED: Cannot modify a loan that is already ${String(freshLoan.status)}.`,
          );
        }

        // Step 2: Atomically credit customer account balance using $inc
        const updatedAccount = await db
          .collection("accounts")
          .findOneAndUpdate(
            {
              _id: customerAccount._id,
              status: "Active",
            },
            {
              $inc: { balance: loanAmount },
              $set: { updatedAt: nowIso },
            },
            { session: mongoSession, returnDocument: "after" },
          );

        if (!updatedAccount) {
          throw new Error(
            "ACCOUNT_ERROR: Customer bank account is not active for disbursement.",
          );
        }

        // Step 3: Update the customer's aggregate totalBalance consistently within session
        if (customerId && ObjectId.isValid(customerId)) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(customerId) },
            {
              $inc: { totalBalance: loanAmount },
              $set: { updatedAt: nowIso },
            },
            { session: mongoSession },
          );
        }

        // Step 4: Insert transaction audit ledger record within session
        await db.collection("transactions").insertOne(
          {
            transactionId,
            senderAccount: "BANK-LOAN-VAULT",
            receiverAccount: String(customerAccount.accountNumber ?? ""),
            receiverAccountId: customerAccount._id.toString(),
            customerId,
            customerEmail,
            loanId: id,
            type: "Loan Disbursement",
            amount: loanAmount,
            fee: 0,
            status: "Completed",
            description: `Loan disbursement for ${String(loanDoc.loanType ?? "Loan")} (Loan ID: ${id})`,
            createdAt: nowIso,
          },
          { session: mongoSession },
        );

        // Step 5: Record loan disbursement in immutable Treasury ledger
        await recordTreasuryEntry(
          db,
          {
            entryType: "LOAN_DISBURSEMENT",
            amount: loanAmount,
            description: `Loan disbursement for ${String(loanDoc.loanType ?? "Loan")} (Loan ID: ${id})`,
            reference: id,
            sourceTransactionId: transactionId,
            sourceKey: `LOAN_DISBURSEMENT:${id}`,
            actorId: String(session?.user?.id ?? ""),
            actorName: String(session?.user?.name ?? sessionUserEmail),
            actorEmail: sessionUserEmail,
            actorRole: "admin",
            createdAt: nowIso,
          },
          mongoSession,
        );

        approvalResponse = {
          id: updatedApproved._id.toString(),
          status: "Active",
          disbursedAmount: loanAmount,
          transactionId,
          accountId: customerAccount._id.toString(),
          accountNumber: String(customerAccount.accountNumber ?? ""),
        };
      });

      return NextResponse.json(
        {
          success: true,
          message: `Loan approved and ৳${loanAmount.toLocaleString("en-BD")} disbursed.`,
          data: approvalResponse,
        },
        { status: 200 },
      );
    } catch (txError: unknown) {
      const msg = (txError as Error)?.message || "";
      if (msg.startsWith("NOT_FOUND:")) {
        return NextResponse.json(
          { success: false, message: msg.replace("NOT_FOUND: ", "") },
          { status: 404 },
        );
      }
      if (msg.startsWith("ALREADY_PROCESSED:")) {
        return NextResponse.json(
          { success: false, message: msg.replace("ALREADY_PROCESSED: ", "") },
          { status: 409 },
        );
      }
      if (msg.startsWith("ACCOUNT_ERROR:")) {
        return NextResponse.json(
          { success: false, message: msg.replace("ACCOUNT_ERROR: ", "") },
          { status: 400 },
        );
      }
      console.error("PATCH /api/loans/[id] transaction error:", txError);
      return NextResponse.json(
        { success: false, message: "Failed to disburse approved loan." },
        { status: 500 },
      );
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("PATCH /api/loans/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update loan application." },
      { status: 500 },
    );
  }
}
