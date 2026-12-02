import { baseApi } from "@/redux/baseApi";
import type {
  ICreateRequestPayload,
  IDecideRequestPayload,
  IDepositWithdrawalRequest,
  IRequestsQueryParams,
  IRequestsResponse,
} from "@/types/request.type";

export const requestApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRequests: builder.query<
      IRequestsResponse,
      IRequestsQueryParams | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.type && params.type !== "ALL") sp.set("type", params.type);
        if (params?.status && params.status !== "ALL")
          sp.set("status", params.status);
        if (params?.sort) sp.set("sort", params.sort);
        if (params?.page !== undefined) sp.set("page", String(params.page));
        if (params?.limit !== undefined) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs ? `/requests?${qs}` : "/requests";
      },
      providesTags: ["requests", "Requests"],
    }),
    createRequest: builder.mutation<
      { success: boolean; message: string; data: IDepositWithdrawalRequest },
      ICreateRequestPayload
    >({
      query: (body) => ({
        url: "/requests",
        method: "POST",
        body,
      }),
      invalidatesTags: ["requests", "Requests"],
    }),
    decideRequest: builder.mutation<
      { success: boolean; message: string },
      IDecideRequestPayload
    >({
      query: ({ id, ...body }) => ({
        url: `/requests/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, arg) =>
        arg?.status === "Approved"
          ? ["requests", "Requests", "transactions", "accounts"]
          : ["requests", "Requests"],
    }),
  }),
});

export const {
  useGetRequestsQuery,
  useCreateRequestMutation,
  useDecideRequestMutation,
} = requestApi;
