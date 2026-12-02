import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import { TREASURY_COLLECTION } from "@/lib/treasury";

export async function GET() {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can view Treasury cash history.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const db = await connectToDatabase();
    const [result] = await db
      .collection(TREASURY_COLLECTION)
      .aggregate<{
        daily: { _id: string; cashDelta: number; entries: number }[];
        balance: { cashBalance: number }[];
      }>([
        {
          $set: {
            __createdAt: {
              $convert: {
                input: "$createdAt",
                to: "date",
                onError: null,
                onNull: null,
              },
            },
          },
        },
        {
          $facet: {
            daily: [
              { $match: { __createdAt: { $ne: null } } },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$__createdAt",
                      timezone: "Asia/Dhaka",
                    },
                  },
                  cashDelta: { $sum: { $ifNull: ["$cashDelta", 0] } },
                  entries: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            balance: [
              {
                $group: {
                  _id: null,
                  cashBalance: { $sum: { $ifNull: ["$cashDelta", 0] } },
                },
              },
            ],
          },
        },
      ])
      .toArray();

    return NextResponse.json(
      {
        success: true,
        message: "Treasury cash history fetched successfully.",
        data: {
          daily: (result?.daily ?? []).map((item) => ({
            dateKey: item._id,
            cashDelta: Number(item.cashDelta ?? 0),
            entries: Number(item.entries ?? 0),
          })),
          currentCashBalance: Number(result?.balance[0]?.cashBalance ?? 0),
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/treasury/chart error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch Treasury cash history." },
      { status: 500 },
    );
  }
}
