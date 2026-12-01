export type TStaffStatus = "Active" | "Inactive" | "Suspended";
export type TStaffRole = "bank-staff" | "admin";

/**
 * Opaque staff user identifier.
 * Currently a MongoDB ObjectId serialized as a string; kept as an alias so the
 * identifier type stays consistent across payloads, filters and responses.
 */
export type TStaffId = string;

/**
 * Date string as returned by the staff API (e.g. "2026-11-25").
 * Kept as a string alias for consistency across request/response contracts.
 */
export type TStaffDate = string;

export interface IStaff {
  id: TStaffId;
  name: string;
  email: string;
  phone?: string;
  role: TStaffRole;
  status: TStaffStatus;
  createdAt?: TStaffDate;
  updatedAt?: TStaffDate;
}

export interface IStaffListResponse {
  success: boolean;
  message: string;
  data: IStaff[];
}

export interface IStaffResponse {
  success: boolean;
  message: string;
  data: IStaff;
}

export interface ICreateStaffPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role?: TStaffRole;
}

export interface IUpdateStaffPayload {
  id: TStaffId;
  name?: string;
  phone?: string;
  role?: TStaffRole;
  status?: TStaffStatus;
}

/** Sort options supported by the staff list contract. */
export type TStaffSortBy = "newest" | "oldest" | "name-asc" | "name-desc";

/** Client/server filter parameters for querying the staff list. */
export interface IStaffFilters {
  search?: string;
  status?: TStaffStatus | "all";
  role?: TStaffRole | "all";
  sortBy?: TStaffSortBy;
}

/** Pagination parameters for the staff list contract. */
export interface IStaffPagination {
  page?: number;
  limit?: number;
}

/** Combined query parameters accepted by the staff list endpoint. */
export interface IStaffListParams extends IStaffFilters, IStaffPagination {}

/** Pagination metadata returned alongside a paginated staff list. */
export interface IStaffPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Paginated staff list response.
 * Additive contract for future server-side pagination; the existing
 * {@link IStaffListResponse} remains the default, backward-compatible shape.
 */
export interface IStaffPaginatedResponse {
  success: boolean;
  message: string;
  data: IStaff[];
  meta: IStaffPaginationMeta;
}