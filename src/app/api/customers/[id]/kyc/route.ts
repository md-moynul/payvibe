import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const roleCheck = await checkAdminRole(
      "Unauthorized: Only Admin can approve or update customer KYC.",
    );
    if (!roleCheck.ok) return roleCheck.response;

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid customer ID." },
        { status: 400 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const expectedKycVersion = body?.expectedKycVersion;
    if (
      !Number.isSafeInteger(expectedKycVersion) ||
      expectedKycVersion < 0 ||
      expectedKycVersion >= Number.MAX_SAFE_INTEGER
    ) {
      return NextResponse.json(
        { success: false, message: "A valid KYC review version is required." },
        { status: 400 },
      );
    }
    const hasKycStatus = body?.kycStatus !== undefined;
    if (
      body?.kycVerified !== undefined &&
      typeof body.kycVerified !== "boolean"
    ) {
      return NextResponse.json(
        { success: false, message: "kycVerified must be a boolean." },
        { status: 400 },
      );
    }
    if (!hasKycStatus && typeof body?.kycVerified !== "boolean") {
      return NextResponse.json(
        {
          success: false,
          message: "Either kycStatus or kycVerified is required.",
        },
        { status: 400 },
      );
    }
    const rawKycStatus =
      typeof body?.kycStatus === "string" ? body.kycStatus.trim() : "";
    const rejectionReason =
      typeof body?.rejectionReason === "string"
        ? body.rejectionReason.trim().slice(0, 300)
        : "";

    let nextKycVerified: boolean;
    let nextKycStatus: "Verified" | "Rejected" | "Pending";

    if (hasKycStatus) {
      if (
        !["Verified", "Pending", "Rejected"].includes(rawKycStatus)
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid KYC status." },
          { status: 400 },
        );
      }

      nextKycStatus = rawKycStatus as "Verified" | "Rejected" | "Pending";
      nextKycVerified = nextKycStatus === "Verified";
      if (nextKycStatus === "Rejected" && !rejectionReason) {
        return NextResponse.json(
          {
            success: false,
            message: "Rejection reason is required when rejecting KYC.",
          },
          { status: 400 },
        );
      }
    } else {
      nextKycVerified = body.kycVerified;
      nextKycStatus = nextKycVerified ? "Verified" : "Pending";
    }

    const now = new Date().toISOString();
    const updateDoc: Record<string, unknown> = {
      kycVerified: nextKycVerified,
      kycStatus: nextKycStatus,
      kycReviewedAt: now,
      kycReviewedBy: String(roleCheck.session.user.id ?? ""),
      updatedAt: now,
    };

    if (nextKycStatus === "Rejected") {
      updateDoc.kycRejectionReason = rejectionReason;
    }

    const db = await connectToDatabase();
    const versionCondition =
      expectedKycVersion === 0
        ? {
            $or: [
              { kycVersion: 0 },
              { kycVersion: null },
              { kycVersion: { $exists: false } },
            ],
          }
        : { kycVersion: expectedKycVersion };
    const result = await db.collection("users").findOneAndUpdate(
      {
        _id: new ObjectId(id),
        role: "customer",
        $and: [versionCondition],
      },
      {
        $set: {
          ...updateDoc,
          kycVersion: expectedKycVersion + 1,
        },
        ...(nextKycStatus !== "Rejected"
          ? { $unset: { kycRejectionReason: "" } }
          : {}),
      },
      { returnDocument: "after" },
    );

    if (!result) {
      const customerExists = await db.collection("users").findOne(
        { _id: new ObjectId(id), role: "customer" },
        { projection: { _id: 1 } },
      );
      if (customerExists) {
        return NextResponse.json(
          {
            success: false,
            message: "This KYC review has changed. Refresh before deciding.",
          },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { success: false, message: "Customer not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message:
        nextKycStatus === "Verified"
          ? "Customer KYC approved successfully."
          : nextKycStatus === "Rejected"
            ? "Customer KYC rejected."
            : "Customer KYC status updated.",
      data: {
        id: result._id.toString(),
        kycVerified: Boolean(result.kycVerified),
        kycStatus: nextKycStatus,
        kycVersion: expectedKycVersion + 1,
        kycRejectionReason: result.kycRejectionReason
          ? String(result.kycRejectionReason)
          : undefined,
      },
    });
  } catch (error) {
    console.error("PATCH /api/customers/[id]/kyc error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update customer KYC status." },
      { status: 500 },
    );
  }
}