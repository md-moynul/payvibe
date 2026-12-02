import { baseApi } from "@/redux/baseApi";
import {
  IRegisterCustomerPayload,
  IRegisterCustomerResponse,
} from "@/types/account.type";
import {
  IUpdateCustomerKycPayload,
  IUpdateCustomerKycResponse,
} from "@/types/auth.type";
import type {
  ICustomerProfileResponse,
  ICustomersQueryParams,
  ICustomersResponse,
  IUpdateCustomerStatusPayload,
  IUpdateCustomerStatusResponse,
} from "@/types/customer.type";

export const customerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyProfile: builder.query<ICustomerProfileResponse, void>({
      query: () => "/customers/me",
      providesTags: ["customers"],
    }),
    getCustomers: builder.query<
      ICustomersResponse,
      ICustomersQueryParams | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search?.trim()) sp.set("search", params.search.trim());
        if (params?.status && params.status !== "ALL")
          sp.set("status", params.status);
        if (params?.kycStatus && params.kycStatus !== "ALL")
          sp.set("kycStatus", params.kycStatus);
        if (params?.sort) sp.set("sort", params.sort);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));

        const qs = sp.toString();
        return qs ? `/customers?${qs}` : "/customers";
      },
      providesTags: ["customers"],
    }),
    registerCustomer: builder.mutation<
      IRegisterCustomerResponse,
      IRegisterCustomerPayload
    >({
      query: (payload) => ({
        url: "/customers",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["customers"],
    }),
    updateCustomerKyc: builder.mutation<
      IUpdateCustomerKycResponse,
      IUpdateCustomerKycPayload
    >({
      query: ({
        id,
        expectedKycVersion,
        kycVerified,
        kycStatus,
        rejectionReason,
      }) => ({
        url: `/customers/${encodeURIComponent(id)}/kyc`,
        method: "PATCH",
        body: {
          expectedKycVersion,
          kycVerified,
          kycStatus,
          rejectionReason,
        },
      }),
      invalidatesTags: ["customers"],
    }),
    updateCustomerStatus: builder.mutation<
      IUpdateCustomerStatusResponse,
      IUpdateCustomerStatusPayload
    >({
      query: ({ id, status }) => ({
        url: `/customers/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["customers"],
    }),
  }),
});

export const {
  useGetMyProfileQuery,
  useGetCustomersQuery,
  useRegisterCustomerMutation,
  useUpdateCustomerKycMutation,
  useUpdateCustomerStatusMutation,
} = customerApi;
