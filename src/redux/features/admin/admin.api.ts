import { baseApi } from "@/redux/baseApi";
import type {
  IAuditLogsQueryParams,
  IAuditLogsResponse,
} from "@/types/audit.type";
import type {
  IAddCapitalPayload,
  IRecordExpensePayload,
  ITreasuryCashHistoryResponse,
  ITreasurySummaryResponse,
  ITreasuryTransactionsQueryParams,
  ITreasuryTransactionsResponse,
} from "@/types/treasury.type";
import type {
  IAdminFeeSettingsResponse,
  IUpdateFeeSettingsPayload,
} from "@/types/fee.type";

export interface IAdminKPI {
  totalCustomers: number;
  totalBankAccounts: number;
  totalStaff: number;
  totalTransactionVolume: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalTransfers: number;
  totalActiveLoans: number;
  pendingRequests: number;
}

export interface IDailyActivityItem {
  date: string;
  label: string;
  deposits: number;
  withdrawals: number;
  transfers: number;
  volume: number;
  count: number;
}

export interface ILoanAnalytics {
  pendingCount: number;
  pendingAmount: number;
  underReviewCount: number;
  underReviewAmount: number;
  approvedCount: number;
  approvedAmount: number;
  rejectedCount: number;
  rejectedAmount: number;
  completedCount: number;
  totalLoansCount: number;
}

export interface IPlatformHealth {
  accounts: {
    active: number;
    frozen: number;
    inactive: number;
    total: number;
    totalReserves: number;
  };
  accountTypes: {
    savings: number;
    current: number;
    business: number;
  };
  customers: {
    verified: number;
    pendingKYC: number;
    rejectedKYC: number;
    total: number;
  };
}

export interface IPendingOperations {
  pendingDeposits: number;
  pendingWithdrawals: number;
  loansAwaitingReview: number;
  pendingKycReviews: number;
  totalPending: number;
}

export interface IRecentTransactionItem {
  id: string;
  transactionId: string;
  senderAccount: string;
  receiverAccount: string;
  customerName: string;
  customerEmail: string;
  type: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface IAdminAnalyticsData {
  kpi: IAdminKPI;
  financialActivity: {
    timeframeDays: number;
    chartData: IDailyActivityItem[];
  };
  loanAnalytics: ILoanAnalytics;
  platformHealth: IPlatformHealth;
  pendingOperations: IPendingOperations;
  recentTransactions: IRecentTransactionItem[];
}

export interface IAdminAnalyticsResponse {
  success: boolean;
  message: string;
  data: IAdminAnalyticsData;
}

export interface IAdminAuditTransaction {
  id: string;
  transactionId: string;
  type: string;
  amount: number;
  fee: number;
  status: string;
  senderAccount: string;
  receiverAccount: string;
  accountNumber: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  reference: string;
  loanId?: string;
  description: string;
  flagged: boolean;
  flagReason?: string;
  createdAt: string;
}

export interface IAdminTransactionsQueryParams {
  search?: string;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface IAdminTransactionsResponse {
  success: boolean;
  message: string;
  data: IAdminAuditTransaction[];
  summary: {
    totalTransactions: number;
    totalVolume: number;
    completedCount: number;
    pendingCount: number;
    flaggedCount: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminAnalytics: builder.query<IAdminAnalyticsResponse, { days?: number } | void>({
      query: (params) => {
        const days = params && params.days ? params.days : 30;
        return `/admin/analytics?days=${days}`;
      },
      providesTags: ["adminAnalytics"],
    }),
    getAdminTransactions: builder.query<
      IAdminTransactionsResponse,
      IAdminTransactionsQueryParams | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.type && params.type !== "ALL") sp.set("type", params.type);
        if (params?.status && params.status !== "ALL")
          sp.set("status", params.status);
        if (params?.from) sp.set("from", params.from);
        if (params?.to) sp.set("to", params.to);
        if (params?.sort) sp.set("sort", params.sort);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs ? `/admin/transactions?${qs}` : "/admin/transactions";
      },
      providesTags: ["transactions"],
    }),
    getAdminAuditLogs: builder.query<
      IAuditLogsResponse,
      IAuditLogsQueryParams | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.action && params.action !== "ALL")
          sp.set("action", params.action);
        if (params?.from) sp.set("from", params.from);
        if (params?.to) sp.set("to", params.to);
        if (params?.sort) sp.set("sort", params.sort);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs ? `/admin/audit-logs?${qs}` : "/admin/audit-logs";
      },
      providesTags: ["accounts"],
    }),
    getTreasurySummary: builder.query<ITreasurySummaryResponse, void>({
      query: () => "/admin/treasury",
      providesTags: ["treasury"],
    }),
    getTreasuryCashHistory: builder.query<
      ITreasuryCashHistoryResponse,
      void
    >({
      query: () => "/admin/treasury/chart",
      providesTags: ["treasury"],
    }),
    getTreasuryTransactions: builder.query<
      ITreasuryTransactionsResponse,
      ITreasuryTransactionsQueryParams | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.entryType && params.entryType !== "ALL")
          sp.set("entryType", params.entryType);
        if (params?.from) sp.set("from", params.from);
        if (params?.to) sp.set("to", params.to);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs
          ? `/admin/treasury/transactions?${qs}`
          : "/admin/treasury/transactions";
      },
      providesTags: ["treasury"],
    }),
    addTreasuryCapital: builder.mutation<
      { success: boolean; message: string },
      IAddCapitalPayload
    >({
      query: (body) => ({
        url: "/admin/treasury/capital",
        method: "POST",
        body,
      }),
      invalidatesTags: ["treasury", "adminAnalytics"],
    }),
    recordTreasuryExpense: builder.mutation<
      { success: boolean; message: string },
      IRecordExpensePayload
    >({
      query: (body) => ({
        url: "/admin/treasury/expenses",
        method: "POST",
        body,
      }),
      invalidatesTags: ["treasury", "adminAnalytics"],
    }),
    getAdminFeeSettings: builder.query<IAdminFeeSettingsResponse, void>({
      query: () => "/admin/fees",
      providesTags: ["fees"],
    }),
    updateAdminFeeSettings: builder.mutation<
      IAdminFeeSettingsResponse,
      IUpdateFeeSettingsPayload
    >({
      query: (body) => ({
        url: "/admin/fees",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["fees", "treasury"],
    }),
  }),
});

export const {
  useGetAdminAnalyticsQuery,
  useGetAdminTransactionsQuery,
  useGetAdminAuditLogsQuery,
  useGetTreasurySummaryQuery,
  useGetTreasuryCashHistoryQuery,
  useGetTreasuryTransactionsQuery,
  useAddTreasuryCapitalMutation,
  useRecordTreasuryExpenseMutation,
  useGetAdminFeeSettingsQuery,
  useUpdateAdminFeeSettingsMutation,
} = adminApi;
