export type UserRole = "admin" | "bank-staff" | "customer";

export interface IAuthUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: UserRole;
}

export interface IInitialState {
  user: IAuthUser | null;
  token?: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
type ICustomerKycDecision =
  | {
      kycStatus: "Verified" | "Rejected" | "Pending";
      kycVerified?: boolean;
    }
  | {
      kycStatus?: never;
      kycVerified: boolean;
    };

export type IUpdateCustomerKycPayload = ICustomerKycDecision & {
  id: string;
  expectedKycVersion: number;
  rejectionReason?: string;
};

export interface IUpdateCustomerKycResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    kycVerified: boolean;
    kycStatus: "Verified" | "Rejected" | "Pending";
    kycRejectionReason?: string;
    kycVersion: number;
  };
}