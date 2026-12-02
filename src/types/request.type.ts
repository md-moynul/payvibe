export type TRequestType = "Deposit" | "Withdrawal";
export type TRequestStatus = "Pending" | "Approved" | "Rejected";

export interface IDepositWithdrawalRequest {
  id: string;
  accountId: string;
  accountNumber: string;
  type: TRequestType;
  amount: number;
  description?: string;
  status: TRequestStatus;
  customerId?: string;
  customerEmail?: string;
  customerName?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  transactionId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface IRequestsQueryParams {
  search?: string;
  type?: string;
  status?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface IRequestsResponse {
  success: boolean;
  message: string;
  data: IDepositWithdrawalRequest[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary?: {
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    depositRequests: number;
    withdrawalRequests: number;
  };
}

export interface ICreateRequestPayload {
  accountId?: string;
  type: TRequestType;
  amount: number;
  description?: string;
}

export interface IDecideRequestPayload {
  id: string;
  status: "Approved" | "Rejected";
  rejectionReason?: string;
}