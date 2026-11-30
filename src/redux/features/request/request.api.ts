import { baseApi } from "@/redux/baseApi";
import type {
  ICreateRequestPayload,
  IDecideRequestPayload,
  IDepositWithdrawalRequest,
} from "@/types/request.type";

export const requestApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRequests: builder.query<
      { success: boolean; message: string; data: IDepositWithdrawalRequest[] },
      void
    >({
      query: () => "/requests",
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
