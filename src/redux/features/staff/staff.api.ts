import { baseApi } from "@/redux/baseApi";
import type {
  ICreateStaffPayload,
  IStaffListParams,
  IStaffListResponse,
  IStaffPaginatedResponse,
  IStaffResponse,
  IUpdateStaffPayload,
} from "@/types/staff.type";

type TStaffListResult = IStaffListResponse | IStaffPaginatedResponse;

/**
 * Serializes staff list query parameters into a URL query string.
 * Empty/undefined values are omitted so the legacy no-arg call still hits
 * `/staff` unchanged.
 */
function buildStaffListUrl(params?: IStaffListParams | void): string {
  if (!params) return "/staff";

  const searchParams = new URLSearchParams();
  const { search, status, role, sortBy, page, limit } = params;

  if (typeof search === "string" && search.trim() !== "") {
    searchParams.set("search", search.trim());
  }
  if (status !== undefined) searchParams.set("status", status);
  if (role !== undefined) searchParams.set("role", role);
  if (sortBy !== undefined) searchParams.set("sortBy", sortBy);
  if (page !== undefined) searchParams.set("page", String(page));
  if (limit !== undefined) searchParams.set("limit", String(limit));

  const queryString = searchParams.toString();
  return queryString ? `/staff?${queryString}` : "/staff";
}

export const staffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStaffList: builder.query<TStaffListResult, IStaffListParams | void>({
      query: (params) => buildStaffListUrl(params),
      providesTags: ["staff"],
    }),
    createStaff: builder.mutation<IStaffResponse, ICreateStaffPayload>({
      query: (payload) => ({
        url: "/staff",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["staff"],
    }),
    updateStaff: builder.mutation<IStaffResponse, IUpdateStaffPayload>({
      query: ({ id, ...body }) => ({
        url: `/staff/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["staff"],
    }),
  }),
});

export const {
  useGetStaffListQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
} = staffApi;