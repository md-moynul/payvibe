import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkRole } from "@/lib/checkRole";

function generateTxnId(prefix: "DP" | "WD") {
  const digits = Math.floor(10000000 + Math.random() * 90000000);
  return `TXN-${prefix}-${digits}`;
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

    // 1. Rejection is handled atomically via findOneAndUpdate on status: "Pending"
    if (nextStatus === "Rejected") {
      const rejectResult = await requestsCol.findOneAndUpdate(
        { _id: new ObjectId(id), status: "Pending" },
        {
          $set: {
            status: "Rejected",
            rejectionReason: rejectionReason || "Rejected by reviewer.",
            reviewedBy: reviewerEmail,
            updatedAt: nowIso,
          },
        },
        { returnDocument: "after" },
      );

      if (!rejectResult) {
        const existing = await requestsCol.findOne({ _id: new ObjectId(id) });
        if (!existing) {
          return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
        }
        return NextResponse.json(
          { success: false, message: `Request is already ${String(existing.status)}.` },
          { status: 400 },
        );
      }

      return NextResponse.json(
        { success: true, message: `${String(rejectResult.type ?? "Request")} request rejected.` },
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
          { _id: new ObjectId(id), status: "Pending" },
          {
            $set: {
              status: "Approved",
              reviewedBy: reviewerEmail,
              updatedAt: nowIso,
            },
          },
          { session, returnDocument: "after" },
        );

        if (!reqDoc) {
          const existing = await requestsCol.findOne({ _id: new ObjectId(id) }, { session });
          if (!existing) {
            throw new Error("NOT_FOUND: Request not found.");
          }
          throw new Error(`ALREADY_PROCESSED: Request is already ${String(existing.status)}.`);
        }

        requestType = String(reqDoc.type ?? "Withdrawal");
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

        // Step C: Atomically update account balance with conditional constraint
        let updateAccountResult;
        if (isDeposit) {
          updateAccountResult = await db.collection("accounts").findOneAndUpdate(
            { _id: accountDoc._id },
            { $inc: { balance: amount }, $set: { updatedAt: nowIso } },
            { session, returnDocument: "after" },
          );
        } else {
          // Conditional check: balance must be >= amount + minBalance
          const minRequired = Number((amount + minBalance).toFixed(2));
          updateAccountResult = await db.collection("accounts").findOneAndUpdate(
            { _id: accountDoc._id, balance: { $gte: minRequired } },
            { $inc: { balance: -amount }, $set: { updatedAt: nowIso } },
            { session, returnDocument: "after" },
          );
        }

        if (!updateAccountResult) {
          throw new Error("INSUFFICIENT_BALANCE: Insufficient account balance to approve withdrawal.");
        }

        const nextBalance = Number(updateAccountResult.balance.toFixed(2));

        // Step D: Update user totalBalance if present
        const ownerId = String(accountDoc.ownerId ?? accountDoc.customerId ?? reqDoc.customerId ?? "");
        if (ownerId && ObjectId.isValid(ownerId)) {
          await db.collection("users").updateOne(
            { _id: new ObjectId(ownerId) },
            { $set: { totalBalance: nextBalance, updatedAt: nowIso } },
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
            fee: 0,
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
          { $set: { transactionId: txnId } },
          { session },
        );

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
