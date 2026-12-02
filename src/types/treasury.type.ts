export type TTreasuryEntryType =
  | "INITIAL_CAPITAL"
  | "ADDITIONAL_CAPITAL"
  | "BANK_EXPENSE"
  | "CUSTOMER_DEPOSIT"
  | "CUSTOMER_WITHDRAWAL"
  | "INTERNAL_TRANSFER"
  | "DEPOSIT_FEE"
  | "TRANSFER_FEE"
  | "WITHDRAWAL_FEE"
  | "LOAN_DISBURSEMENT"
  | "LOAN_REPAYMENT";

export interface ITreasuryLedgerEntry {
  id: string;
  entryId: string;
  entryType: TTreasuryEntryType;
  amount: number;
  cashDelta: number;
  liabilityDelta: number;
  loanReceivableDelta: number;
  feeRevenueDelta: number;
  interestRevenueDelta: number;
  expenseDelta: number;
  description: string;
  reference: string;
  sourceTransactionId?: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  createdAt: string;
}

export interface ITreasurySummary {
  mainBankCashBalance: number;
  initialBankCapital: number;
  additionalCapital: number;
  totalCustomerDeposits: number;
  totalCustomerWithdrawals: number;
  customerDepositLiabilities: number;
  outstandingLoans: number;
  totalTransactionFeeRevenue: number;
  totalLoanInterestRevenue: number;
  totalBankExpenses: number;
  totalEntries: number;
}

export interface ITreasurySummaryResponse {
  success: boolean;
  message: string;
  data: ITreasurySummary;
}

export interface ITreasuryTransactionsQueryParams {
  search?: string;
  entryType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface ITreasuryTransactionsResponse {
  success: boolean;
  message: string;
  data: ITreasuryLedgerEntry[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ITreasuryCashHistoryResponse {
  success: boolean;
  message: string;
  data: {
    daily: {
      dateKey: string;
      cashDelta: number;
      entries: number;
    }[];
    currentCashBalance: number;
  };
}

export interface IAddCapitalPayload {
  capitalType: "INITIAL_CAPITAL" | "ADDITIONAL_CAPITAL";
  amount: number;
  description: string;
  reference?: string;
  idempotencyKey?: string;
}

export interface IRecordExpensePayload {
  amount: number;
  description: string;
  reference?: string;
  idempotencyKey?: string;
}
