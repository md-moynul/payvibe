export type TAuditAction =
  | "ACCOUNT_FREEZE"
  | "ACCOUNT_UNFREEZE"
  | "ACCOUNT_STATUS_UPDATE"
  | "ACCOUNT_LIMIT_UPDATE"
  | "TREASURY_INITIAL_CAPITAL"
  | "TREASURY_ADDITIONAL_CAPITAL"
  | "TREASURY_EXPENSE"
  | "FEE_SETTINGS_UPDATE";

export interface IAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  action: TAuditAction | string;
  targetType: "account" | string;
  targetId: string;
  targetLabel: string;
  relatedResourceId?: string;
  previousValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  reason?: string;
  createdAt: string;
}

export interface IAuditLogsQueryParams {
  search?: string;
  action?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface IAuditLogsResponse {
  success: boolean;
  message: string;
  data: IAuditLog[];
  summary: {
    totalEvents: number;
    freezeEvents: number;
    unfreezeEvents: number;
    limitEvents: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
