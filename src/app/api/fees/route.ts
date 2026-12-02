import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { getFeeSettings } from "@/lib/fees";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const db = await connectToDatabase();
    const settings = await getFeeSettings(db);

    return NextResponse.json(
      {
        success: true,
        message: "Fee rates fetched successfully.",
        data: {
          depositFeeRate: settings.depositFeeRate,
          withdrawalFeeRate: settings.withdrawalFeeRate,
          transferFeeRate: settings.transferFeeRate,
          updatedAt: settings.updatedAt,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/fees error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch fee rates." },
      { status: 500 },
    );
  }
}
