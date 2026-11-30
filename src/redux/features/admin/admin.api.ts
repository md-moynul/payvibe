import { baseApi } from "@/redux/baseApi";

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

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminAnalytics: builder.query<IAdminAnalyticsResponse, { days?: number } | void>({
      query: (params) => {
        const days = params && params.days ? params.days : 30;
        return `/admin/analytics?days=${days}`;
      },
      providesTags: ["adminAnalytics"],
    }),
  }),
});

export const { useGetAdminAnalyticsQuery } = adminApi;
