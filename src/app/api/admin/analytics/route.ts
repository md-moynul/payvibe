import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";

function getDhakaDateKey(date: Date): { key: string; label: string } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const labelFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
  });

  const key = formatter.format(date); // YYYY-MM-DD
  const label = labelFormatter.format(date); // e.g. "Nov 30"
  return { key, label };
}

function generateRollingDhakaDays(daysCount: number): Map<string, {
  date: string;
  label: string;
  deposits: number;
  withdrawals: number;
  transfers: number;
  volume: number;
  count: number;
}> {
  const daysMap = new Map();
  const now = new Date();

  // Create empty slots for each day in range
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const { key, label } = getDhakaDateKey(d);
    daysMap.set(key, {
      date: key,
      label,
      deposits: 0,
      withdrawals: 0,
      transfers: 0,
      volume: 0,
      count: 0,
    });
  }

  return daysMap;
}

export async function GET(req: NextRequest) {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only administrators can access platform analytics.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const { searchParams } = new URL(req.url);
    const timeframeParam = Number(searchParams.get("days") ?? 30);
    const timeframeDays = [7, 30, 90].includes(timeframeParam) ? timeframeParam : 30;

    const db = await connectToDatabase();
    const usersCol = db.collection("users");
    const accountsCol = db.collection("accounts");
    const txnsCol = db.collection("transactions");
    const loansCol = db.collection("loans");
    const requestsCol = db.collection("depositWithdrawalRequests");

    // 1. Parallel Aggregations for Executive KPIs & Platform Health
    const [
      userRoleStats,
      accountHealthStats,
      loanStatusStats,
      requestStatusStats,
      transactionVolumeStats,
      recentTxnsDocs,
      rawTimeframeTxns,
    ] = await Promise.all([
      // Users Breakdown
      usersCol.aggregate([
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
            verifiedKycCount: {
              $sum: { $cond: [{ $eq: ["$kycVerified", true] }, 1, 0] },
            },
            pendingKycCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ["$kycVerified", true] },
                      { $ne: ["$status", "Rejected"] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            rejectedKycCount: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$status", "Rejected"] },
                      { $eq: ["$kycStatus", "Rejected"] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]).toArray(),

      // Accounts Breakdown & Total Reserves
      accountsCol.aggregate([
        {
          $group: {
            _id: null,
            totalAccounts: { $sum: 1 },
            totalBalance: { $sum: { $ifNull: ["$balance", 0] } },
            activeCount: {
              $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] },
            },
            frozenCount: {
              $sum: { $cond: [{ $eq: ["$status", "Frozen"] }, 1, 0] },
            },
            inactiveCount: {
              $sum: {
                $cond: [
                  { $in: ["$status", ["Inactive", "Closed"]] },
                  1,
                  0,
                ],
              },
            },
            savingsCount: {
              $sum: {
                $cond: [{ $eq: ["$accountType", "Savings Account"] }, 1, 0],
              },
            },
            currentCount: {
              $sum: {
                $cond: [{ $eq: ["$accountType", "Current Account"] }, 1, 0],
              },
            },
            businessCount: {
              $sum: {
                $cond: [{ $eq: ["$accountType", "Business Account"] }, 1, 0],
              },
            },
          },
        },
      ]).toArray(),

      // Loans Status Breakdown
      loansCol.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: { $ifNull: ["$requestedAmount", 0] } },
          },
        },
      ]).toArray(),

      // Service Requests Breakdown
      requestsCol.aggregate([
        {
          $group: {
            _id: { type: "$type", status: "$status" },
            count: { $sum: 1 },
            totalAmount: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ]).toArray(),

      // Completed Transactions Totals
      txnsCol.aggregate([
        {
          $match: {
            status: { $in: ["Completed", "Flagged"] },
          },
        },
        {
          $group: {
            _id: "$type",
            count: { $sum: 1 },
            totalAmount: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ]).toArray(),

      // Latest 8 Transactions
      txnsCol
        .find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),

      // Transactions within requested timeframe for activity chart
      txnsCol
        .find({
          status: { $in: ["Completed", "Flagged"] },
          createdAt: {
            $gte: new Date(Date.now() - timeframeDays * 24 * 60 * 60 * 1000).toISOString(),
          },
        })
        .project({
          type: 1,
          amount: 1,
          createdAt: 1,
        })
        .toArray(),
    ]);

    // 2. Compute KPI Metrics
    const customerRoleDoc = userRoleStats.find((r) => r._id === "customer");
    const staffRoleDoc = userRoleStats.find((r) => r._id === "bank-staff");

    const totalCustomers = customerRoleDoc?.count ?? 0;
    const verifiedCustomers = customerRoleDoc?.verifiedKycCount ?? 0;
    const pendingKYCCustomers = customerRoleDoc?.pendingKycCount ?? 0;
    const rejectedKYCCustomers = customerRoleDoc?.rejectedKycCount ?? 0;
    const totalStaff = staffRoleDoc?.count ?? 0;

    const accSummary = accountHealthStats[0] ?? {
      totalAccounts: 0,
      totalBalance: 0,
      activeCount: 0,
      frozenCount: 0,
      inactiveCount: 0,
      savingsCount: 0,
      currentCount: 0,
      businessCount: 0,
    };

    // Calculate completed transaction totals
    let totalDeposits = 0;
    let totalWithdrawals = 0;
    let totalTransfers = 0;
    let totalVolume = 0;

    for (const stat of transactionVolumeStats) {
      const type = String(stat._id);
      const amount = Number(stat.totalAmount ?? 0);
      totalVolume += amount;

      if (type === "Deposit") totalDeposits += amount;
      if (type === "Withdrawal") totalWithdrawals += amount;
      if (type === "Transfer") totalTransfers += amount;
    }

    // Loans summary
    let pendingLoansCount = 0;
    let underReviewLoansCount = 0;
    let approvedLoansCount = 0;
    let rejectedLoansCount = 0;
    let activeLoansCount = 0;
    let completedLoansCount = 0;

    let pendingLoansAmount = 0;
    let underReviewLoansAmount = 0;
    let approvedLoansAmount = 0;
    let rejectedLoansAmount = 0;

    for (const loanStat of loanStatusStats) {
      const status = String(loanStat._id);
      const count = Number(loanStat.count ?? 0);
      const amount = Number(loanStat.totalAmount ?? 0);

      if (status === "Pending") {
        pendingLoansCount += count;
        pendingLoansAmount += amount;
      } else if (status === "Under Review") {
        underReviewLoansCount += count;
        underReviewLoansAmount += amount;
      } else if (status === "Approved") {
        approvedLoansCount += count;
        approvedLoansAmount += amount;
      } else if (status === "Active") {
        activeLoansCount += count;
        approvedLoansAmount += amount;
      } else if (status === "Rejected") {
        rejectedLoansCount += count;
        rejectedLoansAmount += amount;
      } else if (status === "Completed") {
        completedLoansCount += count;
      }
    }

    const totalActiveLoans = activeLoansCount + approvedLoansCount;
    const loansAwaitingReview = pendingLoansCount + underReviewLoansCount;

    // Requests summary
    let pendingDepositRequests = 0;
    let pendingWithdrawalRequests = 0;

    for (const reqStat of requestStatusStats) {
      const reqType = reqStat._id?.type;
      const reqStatus = reqStat._id?.status;
      const count = Number(reqStat.count ?? 0);

      if (reqStatus === "Pending") {
        if (reqType === "Deposit") pendingDepositRequests += count;
        if (reqType === "Withdrawal") pendingWithdrawalRequests += count;
      }
    }

    const totalPendingRequests = pendingDepositRequests + pendingWithdrawalRequests;

    // 3. Build Daily Activity Chart (Asia/Dhaka grouping)
    const dailyMap = generateRollingDhakaDays(timeframeDays);

    for (const txn of rawTimeframeTxns) {
      if (!txn.createdAt) continue;
      const dateObj = new Date(txn.createdAt);
      if (Number.isNaN(dateObj.getTime())) continue;

      const { key } = getDhakaDateKey(dateObj);
      const dayData = dailyMap.get(key);
      if (dayData) {
        const amt = Number(txn.amount ?? 0);
        dayData.count += 1;
        dayData.volume += amt;

        if (txn.type === "Deposit") dayData.deposits += amt;
        else if (txn.type === "Withdrawal") dayData.withdrawals += amt;
        else if (txn.type === "Transfer") dayData.transfers += amt;
      }
    }

    const activityChart = Array.from(dailyMap.values());

    // 4. Clean Recent Transactions
    const recentTransactions = recentTxnsDocs.map((doc) => ({
      id: doc._id.toString(),
      transactionId: String(doc.transactionId ?? `TXN-${doc._id.toString().slice(-8).toUpperCase()}`),
      senderAccount: String(doc.senderAccount ?? "N/A"),
      receiverAccount: String(doc.receiverAccount ?? "N/A"),
      customerName: String(doc.customerName ?? doc.ownerName ?? ""),
      customerEmail: String(doc.customerEmail ?? doc.ownerEmail ?? ""),
      type: String(doc.type ?? "Transfer"),
      amount: Number(doc.amount ?? 0),
      status: String(doc.status ?? "Completed"),
      createdAt: typeof doc.createdAt === "string" ? doc.createdAt : new Date(doc.createdAt ?? Date.now()).toISOString(),
    }));

    return NextResponse.json({
      success: true,
      message: "Admin analytics retrieved successfully.",
      data: {
        kpi: {
          totalCustomers,
          totalBankAccounts: accSummary.totalAccounts,
          totalStaff,
          totalTransactionVolume: totalVolume,
          totalDeposits,
          totalWithdrawals,
          totalTransfers,
          totalActiveLoans,
          pendingRequests: totalPendingRequests,
        },
        financialActivity: {
          timeframeDays,
          chartData: activityChart,
        },
        loanAnalytics: {
          pendingCount: pendingLoansCount,
          pendingAmount: pendingLoansAmount,
          underReviewCount: underReviewLoansCount,
          underReviewAmount: underReviewLoansAmount,
          approvedCount: approvedLoansCount + activeLoansCount,
          approvedAmount: approvedLoansAmount,
          rejectedCount: rejectedLoansCount,
          rejectedAmount: rejectedLoansAmount,
          completedCount: completedLoansCount,
          totalLoansCount:
            pendingLoansCount +
            underReviewLoansCount +
            approvedLoansCount +
            activeLoansCount +
            rejectedLoansCount +
            completedLoansCount,
        },
        platformHealth: {
          accounts: {
            active: accSummary.activeCount,
            frozen: accSummary.frozenCount,
            inactive: accSummary.inactiveCount,
            total: accSummary.totalAccounts,
            totalReserves: accSummary.totalBalance,
          },
          accountTypes: {
            savings: accSummary.savingsCount,
            current: accSummary.currentCount,
            business: accSummary.businessCount,
          },
          customers: {
            verified: verifiedCustomers,
            pendingKYC: pendingKYCCustomers,
            rejectedKYC: rejectedKYCCustomers,
            total: totalCustomers,
          },
        },
        pendingOperations: {
          pendingDeposits: pendingDepositRequests,
          pendingWithdrawals: pendingWithdrawalRequests,
          loansAwaitingReview,
          pendingKycReviews: pendingKYCCustomers,
          totalPending: totalPendingRequests + loansAwaitingReview + pendingKYCCustomers,
        },
        recentTransactions,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/analytics error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error retrieving admin analytics.",
      },
      { status: 500 },
    );
  }
}
