import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import client, { connectToDatabase } from "@/lib/db";
import { isStaffOrAdmin } from "@/lib/checkRole";
import { verifyCustomerBankingEligibility } from "@/lib/customer-eligibility";
import {
  calculateLoanSummary,
  getDefaultInterestRateByType,
} from "@/lib/loan.helper";

const ALLOWED_EMPLOYMENT_STATUSES = [
  "Salaried",
  "Self-Employed",
  "Business Owner",
  "Freelancer",
  "Other",
];

function parsePositiveInteger(value: string | null, defaultValue: number) {
  if (value === null) return defaultValue;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function mongoString(input: unknown) {
  return { $convert: { input, to: "string", onError: "", onNull: "" } };
}

function mongoNumber(input: unknown, fallback = 0) {
  return {
    $convert: {
      input,
      to: "double",
      onError: fallback,
      onNull: fallback,
    },
  };
}

function mongoObjectId(input: unknown) {
  return {
    $convert: {
      input,
      to: "objectId",
      onError: null,
      onNull: null,
    },
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(req.url);
    const search = String(searchParams.get("search") ?? "").trim().toLowerCase();
    const statusParam = String(searchParams.get("status") ?? "").trim();
    const loanTypeParam = String(searchParams.get("loanType") ?? "").trim();
    const sortParam = String(searchParams.get("sort") ?? "newest").trim();
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const db = await connectToDatabase();
    const isPrivileged = isStaffOrAdmin(session.user.role);
    const scopeFilter: Record<string, unknown> = {};

    if (!isPrivileged) {
      const userId = String(session.user.id ?? "").trim();
      const userEmail = String(session.user.email ?? "")
        .trim()
        .toLowerCase();
      const ownerConditions: Record<string, unknown>[] = [];
      if (userId) ownerConditions.push({ customerId: userId });
      if (userEmail) {
        ownerConditions.push({
          customerEmail: userEmail,
          customerId: { $in: [null, ""] },
        });
      }
      if (ownerConditions.length > 0) {
        scopeFilter.$or = ownerConditions;
      } else {
        scopeFilter._id = null;
      }
    }

    const hasPaginationParams =
      searchParams.has("page") || searchParams.has("limit");
    const parsedPage = parsePositiveInteger(pageParam, 1);
    const requestedLimit = parsePositiveInteger(
      limitParam,
      hasPaginationParams ? 10 : 100,
    );
    if (parsedPage === null || requestedLimit === null) {
      return NextResponse.json(
        {
          success: false,
          message: "Page and limit must be positive integers.",
        },
        { status: 400 },
      );
    }
    const requestedPage = parsedPage;
    const limit = Math.min(100, requestedLimit);

    const processedStatuses = ["Approved", "Active", "Completed"];
    const isProcessedLoanExpression = {
      $in: [{ $ifNull: ["$status", "Pending"] }, processedStatuses],
    };
    const accountLookupVariables = {
      isProcessedLoan: isProcessedLoanExpression,
      disbursementAccountId: {
        $trim: {
          input: mongoString({ $ifNull: ["$disbursementAccountId", ""] }),
        },
      },
      disbursementAccountObjectId: mongoObjectId({
        $trim: {
          input: mongoString({ $ifNull: ["$disbursementAccountId", ""] }),
        },
      }),
      loanCustomerId: mongoString({ $ifNull: ["$customerId", ""] }),
      loanCustomerObjectId: mongoObjectId({
        $ifNull: ["$customerId", ""],
      }),
      loanCustomerEmail: {
        $toLower: mongoString({ $ifNull: ["$customerEmail", ""] }),
      },
    };
    const accountLookupPipeline: Record<string, unknown>[] = [
      {
        $match: {
          $expr: {
            $or: [
              {
                $and: [
                  { $eq: ["$$isProcessedLoan", true] },
                  {
                    $eq: ["$_id", "$$disbursementAccountObjectId"],
                  },
                ],
              },
              {
                $and: [
                  { $eq: ["$$isProcessedLoan", false] },
                  {
                    $or: [
                      {
                        $and: [
                          { $ne: ["$$loanCustomerId", ""] },
                          {
                            $or: [
                              { $eq: ["$customerId", "$$loanCustomerId"] },
                              {
                                $and: [
                                  {
                                    $ne: [
                                      "$$loanCustomerObjectId",
                                      null,
                                    ],
                                  },
                                  {
                                    $eq: [
                                      "$customerId",
                                      "$$loanCustomerObjectId",
                                    ],
                                  },
                                ],
                              },
                              { $eq: ["$ownerId", "$$loanCustomerId"] },
                              {
                                $and: [
                                  {
                                    $ne: [
                                      "$$loanCustomerObjectId",
                                      null,
                                    ],
                                  },
                                  {
                                    $eq: [
                                      "$ownerId",
                                      "$$loanCustomerObjectId",
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                        ],
                      },
                      {
                        $and: [
                          { $eq: ["$$loanCustomerId", ""] },
                          { $ne: ["$$loanCustomerEmail", ""] },
                          {
                            $eq: ["$ownerEmail", "$$loanCustomerEmail"],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 1 },
    ];
    const accountLookupStage: Record<string, unknown> = {
      $lookup: {
        from: "accounts",
        let: accountLookupVariables,
        pipeline: [
          ...accountLookupPipeline,
          { $project: { _id: 1, accountNumber: 1, status: 1 } },
        ],
        as: "__matchedAccount",
      },
    };
    const accountSearchLookupStage: Record<string, unknown> = {
      $lookup: {
        from: "accounts",
        let: accountLookupVariables,
        pipeline: [
          ...accountLookupPipeline,
          { $project: { _id: 0, accountNumber: 1 } },
        ],
        as: "__searchMatchedAccount",
      },
    };

    const pageConditions: Record<string, unknown>[] = [];
    const searchConditions: Record<string, unknown>[] = [];
    if (statusParam && statusParam !== "ALL" && statusParam !== "All") {
      const statusExpression = mongoString({
        $ifNull: ["$status", "Pending"],
      });
      pageConditions.push(
        statusParam === "PENDING_GROUP"
          ? {
              $expr: {
                $in: [statusExpression, ["Pending", "Under Review"]],
              },
            }
            : {
                $expr: {
                  $eq: [statusExpression, { $literal: statusParam }],
                },
              },
      );
    }
    if (loanTypeParam && loanTypeParam !== "ALL") {
      pageConditions.push({
        $expr: {
          $eq: [
            mongoString({ $ifNull: ["$loanType", ""] }),
            { $literal: loanTypeParam },
          ],
        },
      });
    }

    const lookupBeforeFiltering = isPrivileged && Boolean(search);
    const searchStagesForPipeline: Record<string, unknown>[] = [];
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchAccountNumber = {
        $let: {
          vars: {
            hasAccount: { $gt: [{ $size: "$__searchMatchedAccount" }, 0] },
            accountNumber: {
              $arrayElemAt: ["$__searchMatchedAccount.accountNumber", 0],
            },
          },
          in: {
            $cond: [
              "$$hasAccount",
              {
                $cond: [
                  isProcessedLoanExpression,
                  {
                    $ifNull: [
                      "$$accountNumber",
                      "$disbursementAccountNumber",
                    ],
                  },
                  { $ifNull: ["$$accountNumber", ""] },
                ],
              },
              { $ifNull: ["$disbursementAccountNumber", ""] },
            ],
          },
        },
      };
      const regexMatch = (input: unknown) => ({
        $expr: {
          $regexMatch: {
            input: mongoString(input),
            regex: escapedSearch,
            options: "i",
          },
        },
      });
      searchConditions.push({
        $or: [
          regexMatch("$customerName"),
          regexMatch("$customerEmail"),
          regexMatch("$loanType"),
          regexMatch("$_id"),
          regexMatch(
            isPrivileged
              ? "$__resolvedAccountNumber"
              : { $ifNull: ["$disbursementAccountNumber", ""] },
          ),
        ],
      });
      if (lookupBeforeFiltering) {
        searchStagesForPipeline.push(accountSearchLookupStage, {
          $set: { __resolvedAccountNumber: searchAccountNumber },
        });
      }
    }

    const sortStage: Record<string, 1 | -1> =
      sortParam === "oldest"
        ? { createdAt: 1, _id: 1 }
        : sortParam === "amount-high"
          ? { requestedAmount: -1, createdAt: -1, _id: 1 }
          : sortParam === "amount-low"
            ? { requestedAmount: 1, createdAt: -1, _id: 1 }
            : { createdAt: -1, _id: 1 };

    const filterStages: Record<string, unknown>[] = [
      { $match: scopeFilter },
      ...(pageConditions.length
        ? [{ $match: { $and: pageConditions } }]
        : []),
      ...searchStagesForPipeline,
      ...(searchConditions.length
        ? [{ $match: { $and: searchConditions } }]
        : []),
    ];
    const pageProjection = {
      _id: 1,
      loanType: 1,
      requestedAmount: 1,
      durationMonths: 1,
      monthlyIncome: 1,
      employmentStatus: 1,
      description: 1,
      interestRate: 1,
      totalPayable: 1,
      monthlyInstallment: 1,
      status: 1,
      customerId: 1,
      customerName: 1,
      customerEmail: 1,
      staffNotes: 1,
      remainingBalance: 1,
      disbursementAccountId: 1,
      disbursementAccountNumber: 1,
      rejectionReason: 1,
      approvedAt: 1,
      disbursementTransactionId: 1,
      reviewedByAdmin: 1,
      createdAt: 1,
      __matchedAccount: 1,
    };
    const buildPageStages = (page: number | null): Record<string, unknown>[] => [
      { $sort: sortStage },
      ...(page !== null
        ? [{ $skip: (page - 1) * limit }, { $limit: limit }]
        : []),
      ...(isPrivileged ? [accountLookupStage] : []),
      { $project: pageProjection },
    ];
    const buildQueryPipeline = (
      page: number | null,
      withFacet: boolean,
    ): Record<string, unknown>[] =>
      withFacet
        ? [
            ...filterStages,
            {
              $facet: {
                data: buildPageStages(page),
                count: [{ $count: "total" }],
              },
            },
          ]
        : [...filterStages, ...buildPageStages(page)];

    type LoanPageDoc = Record<string, unknown> & {
      __matchedAccount?: Record<string, unknown>[];
    };
    type LoanFacetResult = {
      data: LoanPageDoc[];
      count: { total: number }[];
    };

    const numericBsonTypes = ["int", "long", "double"];
    const summaryRate = {
      $max: [
        0,
        {
          $cond: [
            { $in: [{ $type: "$interestRate" }, numericBsonTypes] },
            mongoNumber("$interestRate"),
            {
              $switch: {
                branches: [
                  {
                    case: {
                      $eq: [
                        mongoString({ $ifNull: ["$loanType", ""] }),
                        "Home Loan",
                      ],
                    },
                    then: 9,
                  },
                  {
                    case: {
                      $eq: [
                        mongoString({ $ifNull: ["$loanType", ""] }),
                        "Education Loan",
                      ],
                    },
                    then: 8.5,
                  },
                  {
                    case: {
                      $eq: [
                        mongoString({ $ifNull: ["$loanType", ""] }),
                        "Auto Loan",
                      ],
                    },
                    then: 10.5,
                  },
                  {
                    case: {
                      $eq: [
                        mongoString({ $ifNull: ["$loanType", ""] }),
                        "Business Loan",
                      ],
                    },
                    then: 13,
                  },
                ],
                default: 12,
              },
            },
          ],
        },
      ],
    };
    const summaryPipeline: Record<string, unknown>[] = [
      { $match: scopeFilter },
      {
        $set: {
          __summaryStatus: mongoString({
            $ifNull: ["$status", "Pending"],
          }),
          __summaryRequestedAmount: mongoNumber("$requestedAmount"),
          __summaryPrincipal: {
            $max: [0, mongoNumber("$requestedAmount")],
          },
          __summaryRate: summaryRate,
          __summaryMonths: {
            $max: [
              1,
              {
                $let: {
                  vars: {
                    months: mongoNumber(
                      { $ifNull: ["$durationMonths", 12] },
                      12,
                    ),
                  },
                  in: {
                    $cond: [
                      { $eq: ["$$months", 0] },
                      12,
                      "$$months",
                    ],
                  },
                },
              },
            ],
          },
        },
      },
      {
        $set: {
          __summaryTotalPayable: {
            $cond: [
              { $in: [{ $type: "$totalPayable" }, numericBsonTypes] },
              mongoNumber("$totalPayable"),
              {
                $round: [
                  {
                    $add: [
                      "$__summaryPrincipal",
                      {
                        $round: [
                          {
                            $divide: [
                              {
                                $multiply: [
                                  "$__summaryPrincipal",
                                  "$__summaryRate",
                                  "$__summaryMonths",
                                ],
                              },
                              1200,
                            ],
                          },
                          2,
                        ],
                      },
                    ],
                  },
                  2,
                ],
              },
            ],
          },
        },
      },
      {
        $set: {
          __summaryRemainingBalance: mongoNumber({
            $ifNull: [
              "$remainingBalance",
              "$__summaryTotalPayable",
            ],
          }),
        },
      },
      {
        $group: {
          _id: null,
          totalLoans: { $sum: 1 },
          pendingApplications: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$__summaryStatus",
                    ["Pending", "Under Review"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          approvedLoans: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$__summaryStatus",
                    ["Approved", "Active", "Completed"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          rejectedLoans: {
            $sum: {
              $cond: [{ $eq: ["$__summaryStatus", "Rejected"] }, 1, 0],
            },
          },
          totalDisbursedAmount: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$__summaryStatus",
                    ["Approved", "Active", "Completed"],
                  ],
                },
                "$__summaryRequestedAmount",
                0,
              ],
            },
          },
          outstandingLoanAmount: {
            $sum: {
              $cond: [
                {
                  $in: ["$__summaryStatus", ["Active", "Approved"]],
                },
                "$__summaryRemainingBalance",
                0,
              ],
            },
          },
        },
      },
    ];

    const [pageResult, summaryResults] = await Promise.all([
      (async () => {
        if (!hasPaginationParams) {
          const docs = await db
            .collection("loans")
            .aggregate<LoanPageDoc>(buildQueryPipeline(null, false))
            .toArray();
          return {
            docs,
            total: docs.length,
            safePage: 1,
            totalPages: 1,
          };
        }

        const mongoSession = client.startSession();
        let results: LoanFacetResult[] = [];
        try {
          await mongoSession.withTransaction(
            async () => {
              results = await db
                .collection("loans")
                .aggregate<LoanFacetResult>(
                  buildQueryPipeline(requestedPage, true),
                  { session: mongoSession },
                )
                .toArray();
              const total = Number(results[0]?.count?.[0]?.total ?? 0);
              const totalPages = Math.max(1, Math.ceil(total / limit));
              const safePage = Math.min(requestedPage, totalPages);
              if (total > 0 && safePage !== requestedPage) {
                const data = await db
                  .collection("loans")
                  .aggregate<LoanPageDoc>(
                    buildQueryPipeline(safePage, false),
                    { session: mongoSession },
                  )
                  .toArray();
                results = [
                  {
                    data,
                    count: results[0]?.count ?? [],
                  },
                ];
              }
            },
            { readConcern: { level: "snapshot" } },
          );
          const total = Number(results[0]?.count?.[0]?.total ?? 0);
          const totalPages = Math.max(1, Math.ceil(total / limit));
          return {
            docs: results[0]?.data ?? [],
            total,
            safePage: Math.min(requestedPage, totalPages),
            totalPages,
          };
        } finally {
          await mongoSession.endSession();
        }
      })(),
      db.collection("loans").aggregate<Record<string, unknown>>(
        summaryPipeline,
      ).toArray(),
    ]);

    const { docs, total, safePage, totalPages } = pageResult;

    const rawSummary = summaryResults[0];
    const summary = {
      totalLoans: Number(rawSummary?.totalLoans ?? 0),
      pendingApplications: Number(rawSummary?.pendingApplications ?? 0),
      approvedLoans: Number(rawSummary?.approvedLoans ?? 0),
      rejectedLoans: Number(rawSummary?.rejectedLoans ?? 0),
      totalDisbursedAmount: Number(
        Number(rawSummary?.totalDisbursedAmount ?? 0).toFixed(2),
      ),
      outstandingLoanAmount: Number(
        Number(rawSummary?.outstandingLoanAmount ?? 0).toFixed(2),
      ),
    };
    const pagination = {
      total,
      page: safePage,
      limit: hasPaginationParams ? limit : Math.max(1, total),
      totalPages,
    };

    const allLoans = docs.map((doc) => {
      const requestedAmount = Number(doc.requestedAmount ?? 0);
      const durationMonths = Number(doc.durationMonths ?? 12);
      const loanType = String(doc.loanType ?? "");
      const summary = calculateLoanSummary({
        principal: requestedAmount,
        annualInterestRate:
          typeof doc.interestRate === "number"
            ? doc.interestRate
            : getDefaultInterestRateByType(loanType),
        durationMonths,
      });

      const totalPayable =
        typeof doc.totalPayable === "number"
          ? Number(doc.totalPayable)
          : summary.totalPayable;

      const customerId = String(doc.customerId ?? "");
      const customerEmail = String(doc.customerEmail ?? "").toLowerCase();
      const status = String(doc.status ?? "Pending");
      const isProcessedLoan = ["Approved", "Active", "Completed"].includes(
        status,
      );
      const disbursementAccountId = String(
        doc.disbursementAccountId ?? "",
      ).trim();
      const disbursementAccountNumber = String(
        doc.disbursementAccountNumber ?? "",
      ).trim();
      const account = doc.__matchedAccount?.[0];
      let matchedAccount:
        | {
            accountId: string;
            accountNumber: string;
            accountStatus: string;
          }
        | undefined;

      if (isPrivileged && account && isProcessedLoan && disbursementAccountId) {
        matchedAccount = {
          accountId: disbursementAccountId,
          accountNumber: String(
            account.accountNumber ?? disbursementAccountNumber,
          ),
          accountStatus: String(account.status ?? "Active"),
        };
      } else if (isPrivileged && account && !isProcessedLoan) {
        matchedAccount = {
          accountId: String(account._id),
          accountNumber: String(account.accountNumber ?? ""),
          accountStatus: String(account.status ?? "Active"),
        };
      }

      return {
        id: String(doc._id),
        loanType,
        requestedAmount,
        durationMonths,
        monthlyIncome: Number(doc.monthlyIncome ?? 0),
        employmentStatus: String(doc.employmentStatus ?? ""),
        description: String(doc.description ?? ""),
        interestRate: summary.annualInterestRate,
        totalPayable,
        monthlyInstallment:
          typeof doc.monthlyInstallment === "number"
            ? Number(doc.monthlyInstallment)
            : summary.monthlyInstallment,
        status: String(doc.status ?? "Pending"),
        customerId,
        customerName: String(doc.customerName ?? ""),
        customerEmail,
        staffNotes: String(doc.staffNotes ?? ""),
        remainingBalance: Number(doc.remainingBalance ?? totalPayable),
        ...((matchedAccount?.accountId || disbursementAccountId)
          ? {
              accountId: matchedAccount?.accountId ?? disbursementAccountId,
            }
          : {}),
        ...((matchedAccount?.accountNumber || disbursementAccountNumber)
          ? {
              accountNumber:
                matchedAccount?.accountNumber ?? disbursementAccountNumber,
            }
          : {}),
        ...(matchedAccount?.accountStatus
          ? { accountStatus: matchedAccount.accountStatus }
          : {}),
        ...(doc.rejectionReason
          ? { rejectionReason: String(doc.rejectionReason) }
          : {}),
        ...(doc.approvedAt ? { approvedAt: String(doc.approvedAt) } : {}),
        ...(doc.disbursementTransactionId
          ? {
              disbursementTransactionId: String(
                doc.disbursementTransactionId,
              ),
            }
          : {}),
        ...(doc.reviewedByAdmin
          ? { reviewedByAdmin: String(doc.reviewedByAdmin) }
          : {}),
        createdAt: String(doc.createdAt ?? ""),
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Loans fetched successfully.",
        data: allLoans,
        summary,
        pagination,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/loans error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch loans." },
      { status: 500 },
    );
  }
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
    const loanType = String(body?.loanType ?? "").trim();
    const requestedAmount = Number(body?.requestedAmount);
    const durationMonths = Number(body?.durationMonths);
    const monthlyIncome = Number(body?.monthlyIncome);
    const employmentStatus = String(body?.employmentStatus ?? "").trim();
    const description = String(body?.description ?? "").trim();

    if (
      !loanType ||
      Number.isNaN(requestedAmount) ||
      requestedAmount <= 0 ||
      Number.isNaN(durationMonths) ||
      durationMonths <= 0 ||
      Number.isNaN(monthlyIncome) ||
      monthlyIncome < 0 ||
      !ALLOWED_EMPLOYMENT_STATUSES.includes(employmentStatus)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide valid loan type, requested amount, duration (months), monthly income, and employment status.",
        },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const eligibility = await verifyCustomerBankingEligibility(db, session.user, {
      requireActiveAccount: true,
    });
    if (!eligibility.ok) {
      return NextResponse.json(
        { success: false, message: eligibility.message },
        { status: eligibility.status },
      );
    }

    const createdAt = new Date().toISOString();
    const customerId = String(session.user.id ?? "").trim();
    const customerEmail = String(session.user.email ?? "")
      .trim()
      .toLowerCase();
    const customerName = String(
      session.user.name ?? session.user.email ?? "Customer",
    ).trim();

    const defaultRate = getDefaultInterestRateByType(loanType);
    const loanSummary = calculateLoanSummary({
      principal: requestedAmount,
      annualInterestRate: defaultRate,
      durationMonths,
    });

    const newLoanDoc = {
      loanType,
      requestedAmount,
      durationMonths,
      monthlyIncome,
      employmentStatus,
      description,
      interestRate: loanSummary.annualInterestRate,
      totalPayable: loanSummary.totalPayable,
      monthlyInstallment: loanSummary.monthlyInstallment,
      status: "Pending",
      customerId,
      customerName,
      customerEmail,
      staffNotes: "",
      remainingBalance: loanSummary.totalPayable,
      createdAt,
    };

    const insertResult = await db.collection("loans").insertOne(newLoanDoc);

    return NextResponse.json(
      {
        success: true,
        message: "Loan application submitted successfully.",
        data: {
          id: insertResult.insertedId.toString(),
          ...newLoanDoc,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/loans error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit loan application." },
      { status: 500 },
    );
  }
}