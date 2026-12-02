import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import {
  findAuthenticatedUser,
  resolveCustomerKycStatus,
} from "@/lib/customer-eligibility";
import { normalizeUserRole } from "@/lib/role.helper";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const db = await connectToDatabase();
    const user = await findAuthenticatedUser(db, session.user);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User profile not found." },
        { status: 404 },
      );
    }

    const { kycVerified, kycStatus } = resolveCustomerKycStatus(user);

    return NextResponse.json(
      {
        success: true,
        message: "Profile fetched successfully.",
        data: {
          id: user._id.toString(),
          name: String(user.name ?? ""),
          email: String(user.email ?? ""),
          phone: String(user.phone ?? ""),
          role: normalizeUserRole(user.role),
          status: String(user.status ?? "Active"),
          isActive: user.isActive !== false,
          kycVerified,
          kycStatus,
          kycRejectionReason:
            kycStatus === "Rejected" && user.kycRejectionReason
              ? String(user.kycRejectionReason)
              : undefined,
          kycReviewedAt: user.kycReviewedAt ? String(user.kycReviewedAt) : null,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/customers/me error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch customer profile." },
      { status: 500 },
    );
  }
}
