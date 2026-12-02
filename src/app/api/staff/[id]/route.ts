import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { checkAdminRole } from "@/lib/checkRole";
import { connectToDatabase } from "@/lib/db";
import { PHONE_ERROR_MESSAGE, normalizePhoneNumber } from "@/lib/phone";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const roleCheck = await checkAdminRole();
    if (!roleCheck.ok) return roleCheck.response;

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid staff ID." },
        { status: 400 },
      );
    }

    const body = await req.json();
    const updateFields: Record<string, unknown> = {};
    const unsetFields: Record<string, ""> = {};

    if (typeof body?.name === "string" && body.name.trim()) {
      updateFields.name = body.name.trim();
    }
    if (body?.phone !== undefined) {
      if (body.phone !== null && typeof body.phone !== "string") {
        return NextResponse.json(
          { success: false, message: PHONE_ERROR_MESSAGE },
          { status: 400 },
        );
      }
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      if (!phone) {
        updateFields.phone = "";
        unsetFields.canonicalPhone = "";
      } else {
        const canonicalPhone = normalizePhoneNumber(phone, "BD");
        if (!canonicalPhone) {
          return NextResponse.json(
            { success: false, message: PHONE_ERROR_MESSAGE },
            { status: 400 },
          );
        }
        updateFields.phone = canonicalPhone;
        updateFields.canonicalPhone = canonicalPhone;
      }
    }
    if (
      body?.status === "Active" ||
      body?.status === "Inactive" ||
      body?.status === "Suspended"
    ) {
      updateFields.status = body.status;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields provided for update." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const updated = await db
      .collection("users")
      .findOneAndUpdate(
        { _id: new ObjectId(id), role: "bank-staff" },
        {
          $set: updateFields,
          ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
        },
        { returnDocument: "after" },
      );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Bank staff not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Bank staff updated successfully.",
        data: {
          id: updated._id.toString(),
          name: String(updated.name ?? ""),
          email: String(updated.email ?? ""),
          phone: String(updated.phone ?? ""),
          role: "bank-staff" as const,
          status:
            (updated.status as "Active" | "Inactive" | "Suspended") ?? "Active",
          createdAt:
            typeof updated.createdAt === "string"
              ? updated.createdAt.slice(0, 10)
              : new Date(updated.createdAt ?? Date.now())
                  .toISOString()
                  .slice(0, 10),
        },
      },
      { status: 200 },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A user with this mobile number already exists.",
        },
        { status: 409 },
      );
    }
    console.error("Update staff error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while updating staff.",
      },
      { status: 500 },
    );
  }
}