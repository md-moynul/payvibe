import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import { getTreasurySummary } from "@/lib/treasury";

export async function GET() {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can view Bank Treasury.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const db = await connectToDatabase();
    const summary = await getTreasurySummary(db);

    return NextResponse.json(
      {
        success: true,
        message: "Bank Treasury summary fetched successfully.",
        data: summary,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/treasury error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch Bank Treasury summary." },
      { status: 500 },
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { success: false, message: "Method Not Allowed." },
    { status: 405 },
  );
}

export async function PATCH() {
  return NextResponse.json(
    { success: false, message: "Method Not Allowed." },
    { status: 405 },
  );
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, message: "Method Not Allowed." },
    { status: 405 },
  );
}
