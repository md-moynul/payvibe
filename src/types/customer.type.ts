import type { IDummyCustomer } from "@/components/customer/CustomerStatsGrid";

export type TCustomerStatus = "Active" | "Inactive" | "Flagged";
export type TKycStatus = "Verified" | "Pending" | "Rejected";

export interface ICustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: TCustomerStatus;
  kycVerified: boolean;
  kycStatus?: TKycStatus;
  kycRejectionReason?: string;
  kycReviewedAt?: string;
  kycVersion?: number;
  accountsCount: number;
  totalBalance: number;
  joinedAt: string;
  accountId?: string;
  accountNumber?: string;
  accountStatus?: string;
}

export interface ICustomersQueryParams {
  search?: string;
  status?: string;
  kycStatus?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface IRegisterCustomerPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  pin: string;
}

export interface ICustomerState {
  customers: IDummyCustomer[];
  selectedCustomerEmail: string | null;
  loading: boolean;
  error: string | null;
}

export interface ICustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  isActive: boolean;
  kycVerified: boolean;
  kycStatus: TKycStatus;
  kycRejectionReason?: string;
  kycReviewedAt?: string | null;
}

export interface ICustomerProfileResponse {
  success: boolean;
  message: string;
  data: ICustomerProfile;
}

export interface ICustomersResponse {
  success: boolean;
  message: string;
  data: ICustomer[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary?: {
    totalCustomers: number;
    activeCustomers: number;
    verifiedCustomers: number;
    pendingKyc: number;
    rejectedKyc: number;
  };
}

export interface IRegisterCustomerResponse {
  success: boolean;
  message: string;
  data: ICustomer;
}

export interface IApproveKycPayload {
  id: string;
  kycVerified?: boolean;
}

export interface IApproveKycResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    kycVerified: boolean;
  };
}

export interface IUpdateCustomerStatusPayload {
  id: string;
  status: TCustomerStatus;
}

export interface IUpdateCustomerStatusResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    status: TCustomerStatus;
  };
}