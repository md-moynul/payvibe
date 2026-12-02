import { baseApi } from "@/redux/baseApi";
import type {
  IApplyLoanPayload,
  IApplyLoanResponse,
  IDecideLoanPayload,
  IDecideLoanResponse,
  ILoansQueryParams,
  ILoansResponse,
  IRepayLoanPayload,
  IRepayLoanResponse,
  IReviewLoanPayload,
  IReviewLoanResponse,
} from "@/types/loan.type";

export const loanApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLoans: builder.query<ILoansResponse, ILoansQueryParams | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.status && params.status !== "ALL")
          sp.set("status", params.status);
        if (params?.loanType && params.loanType !== "ALL")
          sp.set("loanType", params.loanType);
        if (params?.sort) sp.set("sort", params.sort);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs ? `/loans?${qs}` : "/loans";
      },
      providesTags: ["loans"],
    }),
    applyLoan: builder.mutation<IApplyLoanResponse, IApplyLoanPayload>({
      query: (payload) => ({
        url: "/loans",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["loans"],
    }),
    reviewLoan: builder.mutation<IReviewLoanResponse, IReviewLoanPayload>({
      query: ({ id, staffNotes, status = "Under Review" }) => ({
        url: `/loans/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { staffNotes, status },
      }),
      invalidatesTags: ["loans"],
    }),
    decideLoan: builder.mutation<IDecideLoanResponse, IDecideLoanPayload>({
      query: ({ id, status, rejectionReason, accountId }) => ({
        url: `/loans/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { status, rejectionReason, accountId },
      }),
      invalidatesTags: ["loans", "accounts", "transactions", "treasury"],
    }),
    repayLoan: builder.mutation<IRepayLoanResponse, IRepayLoanPayload>({
      query: ({ id, amount }) => ({
        url: `/loans/${encodeURIComponent(id)}/repay`,
        method: "POST",
        body: amount !== undefined ? { amount } : {},
      }),
      invalidatesTags: ["loans", "accounts", "transactions", "treasury"],
    }),
  }),
});

export const {
  useGetLoansQuery,
  useApplyLoanMutation,
  useReviewLoanMutation,
  useDecideLoanMutation,
  useRepayLoanMutation,
} = loanApi;
