import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import client, { connectToDatabase } from "@/lib/db";
import { recordTreasuryEntry } from "@/lib/treasury";
import { verifyCustomerBankingEligibility } from "@/lib/customer-eligibility";
import { getFeeSettings } from "@/lib/fees";
import { calculateFeeAmount } from "@/lib/fee-validation";

function generateTransferTxnId(): string {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  return `TXN-FT-${randomDigits}`;
}

function getValidatedOwnerId(...identifiers: unknown[]): string {
  for (const identifier of identifiers) {
    if (identifier instanceof ObjectId) return identifier.toHexString();
    if (
      typeof identifier === "string" &&
      /^[a-f\d]{24}$/i.test(identifier.trim())
    ) {
      return identifier.trim();
    }
  }
  return "";
}

function getBangladeshDailyWindow(now: Date = new Date()): {
  startIso: string;
  endIso: string;
  dateString: string;
} {
  const dateString = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
  }).format(now);
  const start = new Date(`${dateString}T00:00:00+06:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    dateString,
  };
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const body = await req.json();
    const fromAccountId = String(body?.fromAccountId ?? "").trim();
    const recipientAccountNumber = String(
      body?.recipientAccountNumber ?? "",
    )
      .trim()
      .toUpperCase();
    const amount = Number(body?.amount);
    const pin = String(body?.pin ?? "").trim();
    const description = String(body?.description ?? "").trim();

    if (!recipientAccountNumber || Number.isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid recipient account number and amount.",
        },
        { status: 400 },
      );
    }

    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid 4–6 digit transaction PIN.",
        },
        { status: 400 },
      );
    }

    // In production, always use the actual server date and ignore simulatedDate.
    const isProduction = process.env.NODE_ENV === "production";
    let resolvedSimulatedDate: Date | null = null;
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
      resolvedSimulatedDate = parsedDate;
    }

    const db = await connectToDatabase();
    const eligibility = await verifyCustomerBankingEligibility(db, session.user);
    if (!eligibility.ok) {
      return NextResponse.json(
        { success: false, message: eligibility.message },
        { status: eligibility.status },
      );
    }

    const userId = String(session.user.id ?? "").trim();
    const userEmail = String(session.user.email ?? "")
      .trim()
      .toLowerCase();

    // 1. Verify customer & PIN
    const userFilters: Record<string, unknown>[] = [];
    if (userId && ObjectId.isValid(userId)) {
      userFilters.push({ _id: new ObjectId(userId) });
    }
    if (userEmail) {
      userFilters.push({ email: userEmail });
    }

    const userDoc =
      userFilters.length > 0
        ? await db.collection("users").findOne({ $or: userFilters })
        : null;

    if (!userDoc || !userDoc.pin) {
      return NextResponse.json(
        {
          success: false,
          message: "Transaction PIN is not configured for this user.",
        },
        { status: 400 },
      );
    }

    const isPinValid = await bcrypt.compare(pin, String(userDoc.pin));
    if (!isPinValid) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction PIN." },
        { status: 401 },
      );
    }

    // 2. Find sender account belonging to current user
    const ownerConditions: Record<string, unknown>[] = [];
    if (userId) {
      const userIds: (string | ObjectId)[] = [userId];
      if (ObjectId.isValid(userId)) {
        userIds.push(new ObjectId(userId));
      }
      const noOwnerId = { $in: [null, ""] };
      ownerConditions.push(
        {
          customerId: { $in: userIds },
          $or: [
            { ownerId: { $in: userIds } },
            { ownerId: noOwnerId },
          ],
        },
        { customerId: noOwnerId, ownerId: { $in: userIds } },
      );
    }
    if (userEmail) {
      // Email is not ownership: only fall back for accounts with no owner id,
      // so a customer can never debit an account owned by a different user id.
      const noOwnerId = { $in: [null, ""] };
      ownerConditions.push({
        ownerEmail: userEmail,
        customerId: noOwnerId,
        ownerId: noOwnerId,
      });
    }

    if (ownerConditions.length === 0) {
      return NextResponse.json(
        { success: false, message: "Unable to identify account owner." },
        { status: 403 },
      );
    }

    if (fromAccountId && !ObjectId.isValid(fromAccountId)) {
      return NextResponse.json(
        { success: false, message: "Invalid sender bank account ID." },
        { status: 400 },
      );
    }

    const senderFilter: Record<string, unknown> = { $or: ownerConditions };
    if (fromAccountId) {
      senderFilter._id = new ObjectId(fromAccountId);
    }

    const senderAccount = await db.collection("accounts").findOne(senderFilter);
    if (!senderAccount) {
      return NextResponse.json(
        { success: false, message: "Sender bank account not found." },
        { status: 404 },
      );
    }

    if (String(senderAccount.status ?? "Active") !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot transfer from a ${String(senderAccount.status)} account.`,
        },
        { status: 403 },
      );
    }

    // 3. Find receiver account
    const receiverAccount = await db.collection("accounts").findOne({
      accountNumber: recipientAccountNumber,
    });

    if (!receiverAccount) {
      return NextResponse.json(
        { success: false, message: "Recipient bank account not found." },
        { status: 404 },
      );
    }

    if (senderAccount._id.toString() === receiverAccount._id.toString()) {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot transfer funds to the same bank account.",
        },
        { status: 400 },
      );
    }

    if (String(receiverAccount.status ?? "Active") !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: "Recipient bank account is not Active.",
        },
        { status: 400 },
      );
    }

    // 4. Validate limits & parameters before starting transaction
    const minBalance = Number(senderAccount.minBalance ?? 0);
    const maxSingle = Number(senderAccount.maxSingleTransaction ?? 25000);
    const dailyLimit = Number(senderAccount.dailyLimit ?? 50000);
    const transferAmount = Number(amount.toFixed(2));

    if (transferAmount > maxSingle) {
      return NextResponse.json(
        {
          success: false,
          message: `Amount exceeds maximum single transaction limit (৳${maxSingle.toLocaleString("en-BD")}).`,
        },
        { status: 400 },
      );
    }

    // 5. ACID Transaction: Atomic debit, credit, user totalBalance, and transaction logging
    const mongoSession = client.startSession();
    try {
      let transferResponseData: {
        transactionId: string;
        amount: number;
        feeRate: number;
        fee: number;
        totalDeducted: number;
        senderAccount: string;
        receiverAccount: string;
        newBalance: number;
      } | null = null;

      await mongoSession.withTransaction(async () => {
        const txnNow = resolvedSimulatedDate ?? new Date();
        const txnNowIso = txnNow.toISOString();
        const { startIso, endIso } = getBangladeshDailyWindow(txnNow);

        const feeSettings = await getFeeSettings(db, mongoSession);
        const appliedFeeRate = feeSettings.transferFeeRate;
        const appliedFee = calculateFeeAmount(transferAmount, appliedFeeRate);
        const totalSenderDeduction = Number(
          (transferAmount + appliedFee).toFixed(2),
        );

        // Step A: Re-verify daily transfer limit under transaction session using Asia/Dhaka window
        const todayOutgoingTxns = await db
          .collection("transactions")
          .find(
            {
              senderAccount: String(senderAccount.accountNumber),
              type: { $in: ["Transfer", "Fund Transfer"] },
              status: "Completed",
              createdAt: { $gte: startIso, $lt: endIso },
            },
            { session: mongoSession },
          )
          .toArray();

        const spentToday = todayOutgoingTxns.reduce(
          (sum, t) => sum + Number(t.amount ?? 0),
          0,
        );

        if (spentToday + transferAmount > dailyLimit) {
          throw new Error(
            `DAILY_LIMIT_EXCEEDED: Daily transfer limit exceeded (Used today: ৳${spentToday.toLocaleString("en-BD")}, Limit: ৳${dailyLimit.toLocaleString("en-BD")}).`,
          );
        }

        // Step B: Duplicate submission debounce check (within last 2 seconds)
        const debounceWindow = new Date(txnNow.getTime() - 2000).toISOString();
        const recentDuplicate = await db.collection("transactions").findOne(
          {
            senderAccount: String(senderAccount.accountNumber),
            receiverAccount: String(receiverAccount.accountNumber),
            amount: transferAmount,
            status: "Completed",
            createdAt: { $gte: debounceWindow },
          },
          { session: mongoSession },
        );
        if (recentDuplicate) {
          throw new Error(
            "DUPLICATE_SUBMISSION: A matching transfer was just processed. Please wait a moment before trying again.",
          );
        }

        // Step C: Atomic conditional sender balance deduction
        // Enforces balance >= transferAmount + fee + minBalance
        const minRequired = Number(
          (totalSenderDeduction + minBalance).toFixed(2),
        );

        const updateSenderResult = await db
          .collection("accounts")
          .findOneAndUpdate(
            {
              _id: senderAccount._id,
              status: "Active",
              balance: { $gte: minRequired },
            },
            {
              $inc: { balance: -totalSenderDeduction },
              $set: { updatedAt: txnNowIso },
            },
            { session: mongoSession, returnDocument: "after" },
          );

        if (!updateSenderResult) {
          // Identify precise failure reason to maintain existing API error contracts
          const currentSender = await db.collection("accounts").findOne(
            { _id: senderAccount._id },
            { session: mongoSession },
          );

          if (!currentSender) {
            throw new Error("SENDER_NOT_FOUND: Sender bank account not found.");
          }

          if (String(currentSender.status ?? "Active") !== "Active") {
            throw new Error(
              `SENDER_INACTIVE: Cannot transfer from a ${String(currentSender.status)} account.`,
            );
          }

          const currBal = Number(currentSender.balance ?? 0);
          if (currBal < transferAmount) {
            throw new Error(
              `INSUFFICIENT_BALANCE: Insufficient balance (Available: ৳${currBal.toLocaleString("en-BD")}).`,
            );
          }

          throw new Error(
            `BREACH_MIN_BALANCE: Transfer would breach minimum required balance (৳${minBalance.toLocaleString("en-BD")}).`,
          );
        }

        const nextSenderBalance = Number(
          Number(updateSenderResult.balance).toFixed(2),
        );

        // Step D: Atomic receiver balance credit
        const updateReceiverResult = await db
          .collection("accounts")
          .findOneAndUpdate(
            {
              _id: receiverAccount._id,
              status: "Active",
            },
            {
              $inc: { balance: transferAmount },
              $set: { updatedAt: txnNowIso },
            },
            { session: mongoSession, returnDocument: "after" },
          );

        if (!updateReceiverResult) {
          const currentReceiver = await db.collection("accounts").findOne(
            { _id: receiverAccount._id },
            { session: mongoSession },
          );

          if (!currentReceiver) {
            throw new Error(
              "RECEIVER_NOT_FOUND: Recipient bank account not found.",
            );
          }

          throw new Error(
            "RECEIVER_INACTIVE: Recipient bank account is not Active.",
          );
        }

        // Step E: Update user totalBalance records within session
        const senderOwnerId = getValidatedOwnerId(
          senderAccount.ownerId,
          senderAccount.customerId,
          userId,
        );
        if (senderOwnerId) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(senderOwnerId) },
            {
              $inc: { totalBalance: -totalSenderDeduction },
              $set: { updatedAt: txnNowIso },
            },
            { session: mongoSession },
          );
        }

        const receiverOwnerId = getValidatedOwnerId(
          receiverAccount.ownerId,
          receiverAccount.customerId,
        );
        if (receiverOwnerId) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(receiverOwnerId) },
            {
              $inc: { totalBalance: transferAmount },
              $set: { updatedAt: txnNowIso },
            },
            { session: mongoSession },
          );
        }

        // Step F: Insert transaction audit record within the same session
        const transactionId = generateTransferTxnId();
        await db.collection("transactions").insertOne(
          {
            transactionId,
            senderAccount: String(senderAccount.accountNumber),
            receiverAccount: String(receiverAccount.accountNumber),
            customerId: senderOwnerId,
            customerEmail: userEmail,
            type: "Transfer",
            amount: transferAmount,
            feeRate: appliedFeeRate,
            fee: appliedFee,
            status: "Completed",
            description:
              description ||
              `Fund transfer to ${String(receiverAccount.accountNumber)}`,
            createdAt: txnNowIso,
          },
          { session: mongoSession },
        );

        // Step G: Record internal transfer in immutable Treasury ledger (zero net cash or liability change)
        await recordTreasuryEntry(
          db,
          {
            entryType: "INTERNAL_TRANSFER",
            amount: transferAmount,
            description:
              description ||
              `Internal transfer ${String(senderAccount.accountNumber)} -> ${String(receiverAccount.accountNumber)}`,
            reference: transactionId,
            sourceTransactionId: transactionId,
            sourceKey: `INTERNAL_TRANSFER:${transactionId}`,
            actorId: userId,
            actorName: String(session.user.name ?? userEmail),
            actorEmail: userEmail,
            actorRole: "customer",
            createdAt: txnNowIso,
          },
          mongoSession,
        );

        if (appliedFee > 0) {
          await recordTreasuryEntry(
            db,
            {
              entryType: "TRANSFER_FEE",
              amount: appliedFee,
              description: `Internal transfer fee (${appliedFeeRate}%) for ${transactionId}`,
              reference: transactionId,
              sourceTransactionId: transactionId,
              sourceKey: `TRANSFER_FEE:${transactionId}`,
              actorId: userId,
              actorName: String(session.user.name ?? userEmail),
              actorEmail: userEmail,
              actorRole: "customer",
              createdAt: txnNowIso,
            },
            mongoSession,
          );
        }

        transferResponseData = {
          transactionId,
          amount: transferAmount,
          feeRate: appliedFeeRate,
          fee: appliedFee,
          totalDeducted: totalSenderDeduction,
          senderAccount: String(senderAccount.accountNumber),
          receiverAccount: String(receiverAccount.accountNumber),
          newBalance: nextSenderBalance,
        };
      });

      return NextResponse.json(
        {
          success: true,
          message: `৳${transferAmount.toLocaleString("en-BD")} transferred to ${String(receiverAccount.accountNumber)}.`,
          data: transferResponseData,
        },
        { status: 201 },
      );
    } catch (txError: unknown) {
      const msg = (txError as Error)?.message || "";
      if (msg.startsWith("DAILY_LIMIT_EXCEEDED:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("DAILY_LIMIT_EXCEEDED: ", ""),
          },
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
          {
            success: false,
            message: msg.replace("BREACH_MIN_BALANCE: ", ""),
          },
          { status: 400 },
        );
      }
      if (msg.startsWith("SENDER_INACTIVE:")) {
        return NextResponse.json(
          { success: false, message: msg.split(": ")[1] },
          { status: 403 },
        );
      }
      if (msg.startsWith("RECEIVER_INACTIVE:")) {
        return NextResponse.json(
          { success: false, message: msg.split(": ")[1] },
          { status: 400 },
        );
      }
      if (
        msg.startsWith("SENDER_NOT_FOUND:") ||
        msg.startsWith("RECEIVER_NOT_FOUND:")
      ) {
        return NextResponse.json(
          { success: false, message: msg.split(": ")[1] },
          { status: 404 },
        );
      }

      console.error("POST /api/transactions/transfer transaction error:", txError);
      return NextResponse.json(
        { success: false, message: "Failed to process fund transfer." },
        { status: 500 },
      );
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("POST /api/transactions/transfer error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process fund transfer." },
      { status: 500 },
    );
  }
}
