import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkRole } from "@/lib/checkRole";
import { recordTreasuryEntry } from "@/lib/treasury";
import { getFeeSettings } from "@/lib/fees";
import { calculateFeeAmount } from "@/lib/fee-validation";

function generateTxnId(prefix: "DP" | "WD") {
  const digits = Math.floor(10000000 + Math.random() * 90000000);
  return `TXN-${prefix}-${digits}`;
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const roleCheck = await checkRole(
      "Unauthorized: Only Admin or Bank Staff can process requests.",
    );
    if (!roleCheck.ok) return roleCheck.response;

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "Invalid request ID." }, { status: 400 });
    }

    const body = await req.json();
    const nextStatus = String(body?.status ?? "").trim();
    const rejectionReason = String(body?.rejectionReason ?? "").trim();

    if (nextStatus !== "Approved" && nextStatus !== "Rejected") {
      return NextResponse.json(
        { success: false, message: "Status must be Approved or Rejected." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const nowIso = new Date().toISOString();
    const reviewerEmail = roleCheck.session.user.email ?? "";
    const requestsCol = db.collection("depositWithdrawalRequests");

    const pendingRequestFilter = {
      _id: new ObjectId(id),
      $or: [{ status: "Pending" }, { status: null }],
    };

    // Missing/null status is the legacy representation of Pending.
    if (nextStatus === "Rejected") {
      const rejectResult = await requestsCol.findOneAndUpdate(
        {
          ...pendingRequestFilter,
          type: { $in: ["Deposit", "Withdrawal"] },
        },
        [
          {
            $set: {
              status: "Rejected",
              rejectionReason: {
                $literal: rejectionReason || "Rejected by reviewer.",
              },
              reviewedBy: { $literal: reviewerEmail },
              updatedAt: nowIso,
            },
          },
        ],
        { returnDocument: "after" },
      );

      if (!rejectResult) {
        const existing = await requestsCol.findOne({ _id: new ObjectId(id) });
        if (!existing) {
          return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
        }
        if (existing.type !== "Deposit" && existing.type !== "Withdrawal") {
          return NextResponse.json(
            { success: false, message: "Request type must be Deposit or Withdrawal." },
            { status: 400 },
          );
        }
        return NextResponse.json(
          { success: false, message: `Request is already ${String(existing.status)}.` },
          { status: 400 },
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: `${String(rejectResult.type ?? "Deposit")} request rejected.`,
        },
        { status: 200 },
      );
    }

    // 2. Approval is executed in an ACID transaction with atomic conditional balance deduction
    const session = client.startSession();
    try {
      let approvalResponse: { transactionId: string; newBalance: number } | null = null;
      let requestType = "Withdrawal";
      let approvedAmount = 0;

      await session.withTransaction(async () => {
        // Step A: Atomically transition request from Pending to Approved
        const reqDoc = await requestsCol.findOneAndUpdate(
          pendingRequestFilter,
          [
            {
              $set: {
                status: "Approved",
                reviewedBy: { $literal: reviewerEmail },
                updatedAt: nowIso,
              },
            },
          ],
          { session, returnDocument: "after" },
        );

        if (!reqDoc) {
          const existing = await requestsCol.findOne({ _id: new ObjectId(id) }, { session });
          if (!existing) {
            throw new Error("NOT_FOUND: Request not found.");
          }
          throw new Error(`ALREADY_PROCESSED: Request is already ${String(existing.status)}.`);
        }

        if (reqDoc.type !== "Deposit" && reqDoc.type !== "Withdrawal") {
          throw new Error(
            "INVALID_TYPE: Request type must be Deposit or Withdrawal.",
          );
        }
        requestType = reqDoc.type;
        approvedAmount = Number(reqDoc.amount ?? 0);

        // Step B: Validate associated bank account
        if (!ObjectId.isValid(String(reqDoc.accountId ?? ""))) {
          throw new Error("INVALID_ACCOUNT: Associated bank account is invalid.");
        }

        const accountDoc = await db.collection("accounts").findOne(
          { _id: new ObjectId(String(reqDoc.accountId)) },
          { session },
        );

        if (!accountDoc) {
          throw new Error("ACCOUNT_NOT_FOUND: Associated bank account not found.");
        }

        const amount = Number(reqDoc.amount ?? 0);
        const isDeposit = requestType === "Deposit";
        const minBalance = Number(accountDoc.minBalance ?? 0);
        const feeSettings = await getFeeSettings(db, session);
        const appliedFeeRate = isDeposit
          ? feeSettings.depositFeeRate
          : feeSettings.withdrawalFeeRate;
        const appliedFee = calculateFeeAmount(amount, appliedFeeRate);
        const netDepositCredit = Number((amount - appliedFee).toFixed(2));
        const totalWithdrawalDeduction = Number((amount + appliedFee).toFixed(2));

        // Step C: Atomically update account balance with conditional constraint
        let updateAccountResult;
        if (isDeposit) {
          updateAccountResult = await db.collection("accounts").findOneAndUpdate(
            { _id: accountDoc._id },
            { $inc: { balance: netDepositCredit }, $set: { updatedAt: nowIso } },
            { session, returnDocument: "after" },
          );
        } else {
          // Conditional check: balance must be >= amount + fee + minBalance
          const minRequired = Number((totalWithdrawalDeduction + minBalance).toFixed(2));
          updateAccountResult = await db.collection("accounts").findOneAndUpdate(
            { _id: accountDoc._id, balance: { $gte: minRequired } },
            { $inc: { balance: -totalWithdrawalDeduction }, $set: { updatedAt: nowIso } },
            { session, returnDocument: "after" },
          );
        }

        if (!updateAccountResult) {
          throw new Error("INSUFFICIENT_BALANCE: Insufficient account balance to approve withdrawal.");
        }

        const nextBalance = Number(Number(updateAccountResult.balance).toFixed(2));

        // Step D: Update user totalBalance if present
        const ownerId = getValidatedOwnerId(
          accountDoc.ownerId,
          accountDoc.customerId,
          reqDoc.customerId,
        );
        if (ownerId) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(ownerId) },
            {
              $inc: {
                totalBalance: isDeposit
                  ? netDepositCredit
                  : -totalWithdrawalDeduction,
              },
              $set: { updatedAt: nowIso },
            },
            { session },
          );
        }

        // Step E: Insert transaction audit record
        const txnId = generateTxnId(isDeposit ? "DP" : "WD");
        await db.collection("transactions").insertOne(
          {
            transactionId: txnId,
            senderAccount: isDeposit ? "BANK-VAULT" : String(accountDoc.accountNumber ?? ""),
            receiverAccount: isDeposit ? String(accountDoc.accountNumber ?? "") : "BANK-VAULT",
            customerId: String(reqDoc.customerId ?? ownerId),
            customerEmail: String(reqDoc.customerEmail ?? ""),
            type: isDeposit ? "Deposit" : "Withdrawal",
            amount,
            feeRate: appliedFeeRate,
            fee: appliedFee,
            status: "Completed",
            description:
              String(reqDoc.description ?? "") ||
              `${String(reqDoc.type)} approved (Request ID: ${id})`,
            createdAt: nowIso,
          },
          { session },
        );

        // Step F: Attach transactionId to the approved request
        await requestsCol.updateOne(
          { _id: reqDoc._id },
          {
            $set: {
              transactionId: txnId,
              feeRate: appliedFeeRate,
              fee: appliedFee,
            },
          },
          { session },
        );

        // Step G: Record immutable Treasury ledger entry atomically
        const actorId = String(roleCheck.session.user.id ?? "");
        const actorName = String(roleCheck.session.user.name ?? "Reviewer");
        const actorRole = String(roleCheck.session.user.role ?? "bank-staff");

        await recordTreasuryEntry(
          db,
          {
            entryType: isDeposit ? "CUSTOMER_DEPOSIT" : "CUSTOMER_WITHDRAWAL",
            amount,
            description:
              String(reqDoc.description ?? "") ||
              `${isDeposit ? "Approved customer deposit" : "Approved customer withdrawal"} (Request ID: ${id})`,
            reference: txnId,
            sourceTransactionId: txnId,
            sourceKey: `${isDeposit ? "CUSTOMER_DEPOSIT" : "CUSTOMER_WITHDRAWAL"}:${id}`,
            actorId,
            actorName,
            actorEmail: reviewerEmail,
            actorRole,
            createdAt: nowIso,
          },
          session,
        );

        if (appliedFee > 0) {
          const feeEntryType = isDeposit ? "DEPOSIT_FEE" : "WITHDRAWAL_FEE";
          await recordTreasuryEntry(
            db,
            {
              entryType: feeEntryType,
              amount: appliedFee,
              description: `${isDeposit ? "Deposit" : "Withdrawal"} fee (${appliedFeeRate}%) for ${txnId}`,
              reference: txnId,
              sourceTransactionId: txnId,
              sourceKey: `${feeEntryType}:${id}`,
              actorId,
              actorName,
              actorEmail: reviewerEmail,
              actorRole,
              createdAt: nowIso,
            },
            session,
          );
        }

        approvalResponse = { transactionId: txnId, newBalance: nextBalance };
      });

      return NextResponse.json(
        {
          success: true,
          message: `${requestType} of ৳${approvedAmount.toLocaleString("en-BD")} approved and recorded.`,
          data: approvalResponse,
        },
        { status: 200 },
      );
    } catch (txError: unknown) {
      const msg = (txError as Error)?.message || "";
      if (msg.startsWith("NOT_FOUND:")) {
        return NextResponse.json({ success: false, message: msg.replace("NOT_FOUND: ", "") }, { status: 404 });
      }
      if (msg.startsWith("ALREADY_PROCESSED:")) {
        return NextResponse.json({ success: false, message: msg.replace("ALREADY_PROCESSED: ", "") }, { status: 400 });
      }
      if (msg.startsWith("INVALID_TYPE:")) {
        return NextResponse.json(
          { success: false, message: msg.replace("INVALID_TYPE: ", "") },
          { status: 400 },
        );
      }
      if (msg.startsWith("INSUFFICIENT_BALANCE:")) {
        return NextResponse.json({ success: false, message: msg.replace("INSUFFICIENT_BALANCE: ", "") }, { status: 400 });
      }
      if (msg.startsWith("INVALID_ACCOUNT:") || msg.startsWith("ACCOUNT_NOT_FOUND:")) {
        return NextResponse.json({ success: false, message: msg.split(": ")[1] }, { status: 400 });
      }
      console.error("PATCH /api/requests/[id] transaction error:", txError);
      return NextResponse.json({ success: false, message: "Failed to process request." }, { status: 500 });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    console.error("PATCH /api/requests/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process request." },
      { status: 500 },
    );
  }
}
