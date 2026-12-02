"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  Chip,
  Modal,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  Vault,
  Wallet,
  X,
} from "lucide-react";
import {
  useAddTreasuryCapitalMutation,
  useGetTreasurySummaryQuery,
  useGetTreasuryTransactionsQuery,
  useRecordTreasuryExpenseMutation,
} from "@/redux/features/admin/admin.api";
import type { TTreasuryEntryType } from "@/types/treasury.type";
import TreasuryAccountsPanel from "./TreasuryAccountsPanel";
import TreasuryCashChart from "./TreasuryCashChart";
import RecentTreasuryTransactions from "./RecentTreasuryTransactions";
import TreasuryFeeSettingsCard from "./TreasuryFeeSettingsCard";
import {
  MAX_TREASURY_DESCRIPTION_LENGTH,
  MAX_TREASURY_REFERENCE_LENGTH,
  validateTreasuryAmount,
  validateTreasuryDescription,
} from "@/lib/treasury-validation";

const ENTRY_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "ALL", label: "All Ledger Types" },
  { value: "INITIAL_CAPITAL", label: "Initial Capital" },
  { value: "ADDITIONAL_CAPITAL", label: "Additional Capital" },
  { value: "CUSTOMER_DEPOSIT", label: "Customer Deposit" },
  { value: "CUSTOMER_WITHDRAWAL", label: "Customer Withdrawal" },
  { value: "INTERNAL_TRANSFER", label: "Internal Transfer" },
  { value: "DEPOSIT_FEE", label: "Deposit Fee" },
  { value: "TRANSFER_FEE", label: "Transfer Fee" },
  { value: "WITHDRAWAL_FEE", label: "Withdrawal Fee" },
  { value: "BANK_EXPENSE", label: "Bank Expense" },
  { value: "LOAN_DISBURSEMENT", label: "Loan Disbursement" },
  { value: "LOAN_REPAYMENT", label: "Loan Repayment" },
];

const ENTRY_TYPE_LABELS: Record<TTreasuryEntryType, string> = {
  INITIAL_CAPITAL: "Initial Capital",
  ADDITIONAL_CAPITAL: "Additional Capital",
  CUSTOMER_DEPOSIT: "Customer Deposit",
  CUSTOMER_WITHDRAWAL: "Customer Withdrawal",
  INTERNAL_TRANSFER: "Internal Transfer",
  DEPOSIT_FEE: "Deposit Fee",
  TRANSFER_FEE: "Transfer Fee",
  WITHDRAWAL_FEE: "Withdrawal Fee",
  BANK_EXPENSE: "Bank Expense",
  LOAN_DISBURSEMENT: "Loan Disbursement",
  LOAN_REPAYMENT: "Loan Repayment",
};

function getIdempotencyKey(
  current: { fingerprint: string; key: string } | null,
  prefix: string,
  payload: Record<string, unknown>,
): { fingerprint: string; key: string } {
  const fingerprint = JSON.stringify(payload);
  return current?.fingerprint === fingerprint
    ? current
    : { fingerprint, key: `${prefix}-${crypto.randomUUID()}` };
}

function formatCurrency(value: number): string {
  return `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDelta(val: number): string {
  if (val === 0) return "৳0";
  const prefix = val > 0 ? "+" : "-";
  return `${prefix}৳${Math.abs(val).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminTreasuryView() {
  const [search, setSearch] = useState("");
  const [entryType, setEntryType] = useState("ALL");
  const [page, setPage] = useState(1);
  const limit = 12;

  const [capitalModalOpen, setCapitalModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  // Capital form state
  const [capitalType, setCapitalType] = useState<
    "INITIAL_CAPITAL" | "ADDITIONAL_CAPITAL"
  >("ADDITIONAL_CAPITAL");
  const [capitalAmount, setCapitalAmount] = useState("");
  const [capitalDescription, setCapitalDescription] = useState("");
  const [capitalReference, setCapitalReference] = useState("");
  const [capitalError, setCapitalError] = useState<string | null>(null);
  const capitalIdempotencyRef = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);

  // Expense form state
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseReference, setExpenseReference] = useState("");
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const expenseIdempotencyRef = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);

  const {
    data: summaryRes,
    isLoading: summaryLoading,
    isFetching: summaryFetching,
    isError: summaryError,
    refetch: refetchSummary,
  } = useGetTreasurySummaryQuery();

  const {
    data: txRes,
    isLoading: txLoading,
    isFetching: txFetching,
    isError: txError,
    refetch: refetchTx,
  } = useGetTreasuryTransactionsQuery({
    search,
    entryType,
    page,
    limit,
  });
  const {
    data: recentTxRes,
    isLoading: recentTxLoading,
    isError: recentTxError,
    refetch: refetchRecentTx,
  } = useGetTreasuryTransactionsQuery({ page: 1, limit: 5 });

  const [addCapital, { isLoading: addingCapital }] =
    useAddTreasuryCapitalMutation();
  const [recordExpense, { isLoading: recordingExpense }] =
    useRecordTreasuryExpenseMutation();

  const summary = summaryRes?.data;
  const hasInitialCapital = (summary?.initialBankCapital ?? 0) > 0;
  const entries = txRes?.data ?? [];
  const recentEntries = recentTxRes?.data ?? [];
  const pagination = txRes?.pagination ?? {
    total: 0,
    page: 1,
    limit,
    totalPages: 1,
  };

  const kpiCards = useMemo(
    () => [
      {
        title: "Main Bank Cash Balance",
        value: summary
          ? formatCurrency(summary.mainBankCashBalance)
          : "Unavailable",
        subtitle: "Derived from immutable ledger",
        icon: Vault,
        accent: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF]",
      },
      {
        title: "Initial Bank Capital",
        value: summary
          ? formatCurrency(summary.initialBankCapital)
          : "Unavailable",
        subtitle: "Founding capital injection",
        icon: Landmark,
        accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
      },
      {
        title: "Additional Capital",
        value: summary
          ? formatCurrency(summary.additionalCapital)
          : "Unavailable",
        subtitle: "Subsequent capital reserves",
        icon: TrendingUp,
        accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      },
      {
        title: "Total Customer Deposits",
        value: summary
          ? formatCurrency(summary.totalCustomerDeposits)
          : "Unavailable",
        subtitle: summary
          ? `Net liability: ${formatCurrency(summary.customerDepositLiabilities)}`
          : "Unavailable",
        icon: ArrowDownLeft,
        accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      },
      {
        title: "Total Customer Withdrawals",
        value: summary
          ? formatCurrency(summary.totalCustomerWithdrawals)
          : "Unavailable",
        subtitle: "Approved cash outflows",
        icon: ArrowUpRight,
        accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      },
      {
        title: "Outstanding Loans",
        value: summary
          ? formatCurrency(summary.outstandingLoans)
          : "Unavailable",
        subtitle: "Active loan receivables",
        icon: Wallet,
        accent: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      },
      {
        title: "Transaction Fee Revenue",
        value: summary
          ? formatCurrency(summary.totalTransactionFeeRevenue)
          : "Unavailable",
        subtitle: "Transfer & withdrawal fees",
        icon: Banknote,
        accent: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
      },
      {
        title: "Loan Interest Revenue",
        value: summary
          ? formatCurrency(summary.totalLoanInterestRevenue)
          : "Unavailable",
        subtitle: "Recognized loan interest",
        icon: Banknote,
        accent: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
      },
      {
        title: "Total Bank Expenses",
        value: summary
          ? formatCurrency(summary.totalBankExpenses)
          : "Unavailable",
        subtitle: "Recorded operational costs",
        icon: TrendingDown,
        accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      },
    ],
    [summary],
  );

  const openCapitalModal = (defaultInitial: boolean) => {
    setCapitalType(
      defaultInitial && !hasInitialCapital
        ? "INITIAL_CAPITAL"
        : "ADDITIONAL_CAPITAL",
    );
    setCapitalAmount("");
    setCapitalDescription("");
    setCapitalReference("");
    setCapitalError(null);
    capitalIdempotencyRef.current = null;
    setCapitalModalOpen(true);
  };

  const openExpenseModal = () => {
    setExpenseAmount("");
    setExpenseDescription("");
    setExpenseReference("");
    setExpenseError(null);
    expenseIdempotencyRef.current = null;
    setExpenseModalOpen(true);
  };

  const handleCapitalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCapitalError(null);

    if (capitalType === "INITIAL_CAPITAL" && hasInitialCapital) {
      setCapitalError(
        "Initial Capital has already been recorded. Please select Additional Capital.",
      );
      return;
    }

    const amountCheck = validateTreasuryAmount(capitalAmount);
    if (!amountCheck.ok) {
      setCapitalError(amountCheck.error);
      return;
    }

    const descCheck = validateTreasuryDescription(
      capitalDescription,
      "Description / reason",
    );
    if (!descCheck.ok) {
      setCapitalError(descCheck.error);
      return;
    }

    try {
      const payload = {
        capitalType,
        amount: amountCheck.value,
        description: descCheck.value,
        reference:
          capitalReference.trim().slice(0, MAX_TREASURY_REFERENCE_LENGTH) ||
          undefined,
      };
      const operation = getIdempotencyKey(
        capitalIdempotencyRef.current,
        "CAP",
        payload,
      );
      capitalIdempotencyRef.current = operation;
      const res = await addCapital({
        ...payload,
        idempotencyKey: operation.key,
      }).unwrap();

      toast.success(res.message || "Bank capital recorded.");
      capitalIdempotencyRef.current = null;
      setCapitalModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { status?: number; data?: { message?: string } };
      if (errObj?.status === 409) {
        refetchSummary();
        refetchTx();
        refetchRecentTx();
      }
      const msg =
        errObj?.data?.message || "Failed to record bank capital.";
      setCapitalError(msg);
    }
  };

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError(null);

    const amountCheck = validateTreasuryAmount(expenseAmount);
    if (!amountCheck.ok) {
      setExpenseError(amountCheck.error);
      return;
    }

    const descCheck = validateTreasuryDescription(
      expenseDescription,
      "Expense description / reason",
    );
    if (!descCheck.ok) {
      setExpenseError(descCheck.error);
      return;
    }

    try {
      const payload = {
        amount: amountCheck.value,
        description: descCheck.value,
        reference:
          expenseReference.trim().slice(0, MAX_TREASURY_REFERENCE_LENGTH) ||
          undefined,
      };
      const operation = getIdempotencyKey(
        expenseIdempotencyRef.current,
        "EXP",
        payload,
      );
      expenseIdempotencyRef.current = operation;
      const res = await recordExpense({
        ...payload,
        idempotencyKey: operation.key,
      }).unwrap();

      toast.success(res.message || "Bank expense recorded.");
      expenseIdempotencyRef.current = null;
      setExpenseModalOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to record bank expense.";
      setExpenseError(msg);
    }
  };

  const handleRefresh = () => {
    refetchSummary();
    refetchTx();
    refetchRecentTx();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary)">
            Bank Treasury
          </h1>
          <p className="text-sm text-(--text-secondary) mt-1">
            Real-time Bank Cash, Capital Reserves, Customer Liabilities, Loans
            &amp; Fee Revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            onPress={handleRefresh}
            isDisabled={summaryFetching || txFetching || recentTxLoading}
            className="h-9.5 px-3.5 rounded-xl border-(--border) bg-(--surface) text-(--text-primary) font-medium cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${
                summaryFetching || txFetching || recentTxLoading
                  ? "animate-spin"
                  : ""
              }`}
            />
            Refresh
          </Button>

          <Button
            size="sm"
            variant="outline"
            onPress={openExpenseModal}
            className="h-9.5 px-4 rounded-xl border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 font-semibold cursor-pointer"
          >
            <Receipt className="h-3.5 w-3.5 mr-1.5" />
            Record Expense
          </Button>

          <Button
            size="sm"
            variant="primary"
            onPress={() =>
              openCapitalModal((summary?.initialBankCapital ?? 0) === 0)
            }
            className="h-9.5 px-4 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Capital
          </Button>
        </div>
      </div>

      {summaryError && (
        <Alert
          status="danger"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <AlertIndicator className="text-rose-600 dark:text-rose-400" />
          <AlertContent>
            <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
              {summary
                ? "The latest summary could not be loaded. Showing cached values."
                : "Treasury summary could not be loaded."}
            </AlertTitle>
          </AlertContent>
          <Button
            size="sm"
            variant="outline"
            onPress={() => refetchSummary()}
            isDisabled={summaryFetching}
          >
            Retry summary
          </Button>
        </Alert>
      )}

      {/* Treasury Accounts Panel + Cash Balance Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4">
          <TreasuryAccountsPanel
            summary={summary}
            isLoading={summaryLoading || (summaryError && !summary)}
          />
        </div>
        <div className="lg:col-span-8">
          <TreasuryCashChart />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-(--text-muted)">
            Financial Position &amp; Flows
          </h2>
          <span className="text-xs text-(--text-muted)">
            9 live ledger metrics
          </span>
        </div>

        {summaryLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="h-30 rounded-2xl border border-(--border) bg-(--surface) animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs hover:border-[#635BFF]/40 hover:shadow-md transition-all flex items-start justify-between gap-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-(--text-secondary) truncate">
                      {card.title}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-(--text-primary) tracking-tight">
                      {card.value}
                    </p>
                    <p className="text-xs text-(--text-muted) truncate">
                      {card.subtitle}
                    </p>
                  </div>
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Treasury Transactions */}
      <>
        {recentTxError && (
          <Alert
            status="danger"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <AlertIndicator className="text-rose-600 dark:text-rose-400" />
            <AlertContent>
              <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
                {recentTxRes
                  ? "Recent entries could not be refreshed. Showing cached values."
                  : "Recent Treasury entries could not be loaded."}
              </AlertTitle>
            </AlertContent>
            <Button
              size="sm"
              variant="outline"
              onPress={() => refetchRecentTx()}
              isDisabled={recentTxLoading}
            >
              Retry recent entries
            </Button>
          </Alert>
        )}
        <RecentTreasuryTransactions
          entries={recentEntries}
          isLoading={recentTxLoading}
          onViewAll={() => {
            document
              .getElementById("treasury-ledger-history")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </>

      {/* Admin Transaction Fee Settings */}
      <TreasuryFeeSettingsCard />

      {/* Complete Treasury Ledger History */}
      <Card
        id="treasury-ledger-history"
        className="rounded-2xl border border-(--border) bg-(--surface) shadow-xs overflow-hidden scroll-mt-20"
      >
        <div className="p-4 sm:p-5 border-b border-(--border) flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--text-primary)">
              Treasury Ledger History
            </h2>
            <p className="text-xs text-(--text-muted)">
              {txError && !txRes
                ? "Ledger entry count is unavailable"
                : `${pagination.total} immutable journal ${pagination.total === 1 ? "entry" : "entries"} recorded`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-(--text-muted) absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, ref, description..."
                className="w-full sm:w-64 h-9.5 pl-9 pr-3 rounded-xl border border-(--border) bg-(--surface-secondary)/50 text-xs sm:text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <select
              value={entryType}
              onChange={(e) => {
                setEntryType(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by ledger entry type"
              className="h-9.5 px-3 rounded-xl border border-(--border) bg-(--surface-secondary)/50 text-xs sm:text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
            >
              {ENTRY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#635BFF] text-white text-xs font-semibold uppercase tracking-wider">
                <th className="px-4 py-3">Entry ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Cash Impact</th>
                <th className="px-4 py-3">Liability Impact</th>
                <th className="px-4 py-3">Description &amp; Ref</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border) text-xs sm:text-sm">
              {txLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="inline-flex items-center gap-2 text-(--text-muted)">
                      <Spinner size="sm" />
                      <span>Loading Treasury ledger...</span>
                    </div>
                  </td>
                </tr>
              ) : txError && !txRes ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-rose-600">
                    <div className="flex flex-col items-center gap-2">
                      <span>Unable to load Treasury ledger entries.</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => refetchTx()}
                        isDisabled={txFetching}
                      >
                        Retry history
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-(--text-muted)"
                  >
                    No treasury ledger entries found matching your filters.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-(--surface-secondary)/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-(--text-primary) whitespace-nowrap">
                      {entry.entryId}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={
                          entry.cashDelta > 0
                            ? "success"
                            : entry.cashDelta < 0
                              ? "danger"
                              : "default"
                        }
                        className="text-[11px] font-semibold"
                      >
                        {ENTRY_TYPE_LABELS[entry.entryType] || entry.entryType}
                      </Chip>
                    </td>
                    <td className="px-4 py-3 font-semibold text-(--text-primary) whitespace-nowrap">
                      {formatCurrency(entry.amount)}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap ${
                        entry.cashDelta > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : entry.cashDelta < 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-(--text-muted)"
                      }`}
                    >
                      {formatDelta(entry.cashDelta)}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap ${
                        entry.liabilityDelta > 0
                          ? "text-sky-600 dark:text-sky-400"
                          : entry.liabilityDelta < 0
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-(--text-muted)"
                      }`}
                    >
                      {formatDelta(entry.liabilityDelta)}
                    </td>
                    <td className="px-4 py-3 min-w-[220px] max-w-xs">
                      <p className="text-xs font-medium text-(--text-primary) line-clamp-1">
                        {entry.description}
                      </p>
                      <p className="text-[11px] font-mono text-(--text-muted) truncate">
                        Ref: {entry.reference || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-xs font-medium text-(--text-primary)">
                        {entry.actorName || "System"}
                      </p>
                      <p className="text-[11px] text-(--text-muted)">
                        {entry.actorEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-(--text-muted) whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-(--border) flex items-center justify-between gap-3">
          <p className="text-xs text-(--text-muted)">
            {txError && !txRes
              ? "History unavailable"
              : `Page ${pagination.page} of ${pagination.totalPages}`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              isDisabled={(txError && !txRes) || pagination.page <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 rounded-lg border-(--border) cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              isDisabled={
                (txError && !txRes) || pagination.page >= pagination.totalPages
              }
              onPress={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="h-8 px-2.5 rounded-lg border-(--border) cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Add Capital Modal */}
      {capitalModalOpen && (
        <Modal.Backdrop
          isOpen
          isDismissable={!addingCapital}
          onOpenChange={(open) => {
            if (!open && !addingCapital) setCapitalModalOpen(false);
          }}
          className="bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-label="Add Bank Capital"
              className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-(--text-primary)">
                    Add Bank Capital
                  </h2>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    Record Initial or Additional Bank Capital in the Treasury
                    ledger.
                  </p>
                </div>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="Close Add Capital modal"
                  onPress={() => setCapitalModalOpen(false)}
                  isDisabled={addingCapital}
                  className="cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {capitalError && (
                <Alert
                  status="danger"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                >
                  <AlertIndicator className="text-rose-600 dark:text-rose-400" />
                  <AlertContent>
                    <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
                      {capitalError}
                    </AlertTitle>
                  </AlertContent>
                </Alert>
              )}

              <form onSubmit={handleCapitalSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-(--text-secondary)">
                    Capital Type
                  </label>
                  <select
                    value={capitalType}
                    onChange={(e) =>
                      setCapitalType(
                        e.target.value as
                          | "INITIAL_CAPITAL"
                          | "ADDITIONAL_CAPITAL",
                      )
                    }
                    disabled={addingCapital}
                    className="w-full h-10 px-3 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  >
                    <option
                      value="INITIAL_CAPITAL"
                      disabled={hasInitialCapital}
                    >
                      {hasInitialCapital
                        ? "Initial Capital (Already Recorded)"
                        : "Initial Capital"}
                    </option>
                    <option value="ADDITIONAL_CAPITAL">
                      Additional Capital
                    </option>
                  </select>
                  {hasInitialCapital && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-lg px-3 py-2">
                      Initial Capital has already been recorded. Subsequent
                      capital injections must be recorded as Additional Capital.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-(--text-secondary)">
                    Amount (BDT)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={addingCapital}
                    value={capitalAmount}
                    onChange={(e) => setCapitalAmount(e.target.value)}
                    placeholder="e.g., 500000"
                    className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-(--text-secondary)">
                    Reference (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={MAX_TREASURY_REFERENCE_LENGTH}
                    disabled={addingCapital}
                    value={capitalReference}
                    onChange={(e) => setCapitalReference(e.target.value)}
                    placeholder="e.g., BOARD-RES-2026-01"
                    className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-(--text-secondary)">
                      Description / Reason
                    </label>
                    <span className="text-[11px] text-(--text-muted)">
                      {capitalDescription.trim().length}/
                      {MAX_TREASURY_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    maxLength={MAX_TREASURY_DESCRIPTION_LENGTH}
                    disabled={addingCapital}
                    value={capitalDescription}
                    onChange={(e) => setCapitalDescription(e.target.value)}
                    placeholder="Reason for capital injection..."
                    className="w-full rounded-xl border border-(--border) bg-(--surface-secondary)/40 px-3.5 py-2.5 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-(--border)">
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => setCapitalModalOpen(false)}
                    isDisabled={addingCapital}
                    className="h-9.5 px-4 rounded-xl border-(--border) cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isDisabled={addingCapital}
                    className="h-9.5 px-4 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold cursor-pointer"
                  >
                    {addingCapital ? "Recording..." : "Record Capital"}
                  </Button>
                </div>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}

      {/* Record Expense Modal */}
      {expenseModalOpen && (
        <Modal.Backdrop
          isOpen
          isDismissable={!recordingExpense}
          onOpenChange={(open) => {
            if (!open && !recordingExpense) setExpenseModalOpen(false);
          }}
          className="bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-label="Record Bank Expense"
              className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-(--text-primary)">
                    Record Bank Expense
                  </h2>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    Deducts from Main Bank Cash Balance via an immutable ledger
                    entry.
                  </p>
                </div>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="Close Record Expense modal"
                  onPress={() => setExpenseModalOpen(false)}
                  isDisabled={recordingExpense}
                  className="cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {expenseError && (
                <Alert
                  status="danger"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                >
                  <AlertIndicator className="text-rose-600 dark:text-rose-400" />
                  <AlertContent>
                    <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
                      {expenseError}
                    </AlertTitle>
                  </AlertContent>
                </Alert>
              )}

              <form onSubmit={handleExpenseSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-(--text-secondary)">
                    Amount (BDT)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={recordingExpense}
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="e.g., 15000"
                    className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-(--text-secondary)">
                    Reference / Invoice (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={MAX_TREASURY_REFERENCE_LENGTH}
                    disabled={recordingExpense}
                    value={expenseReference}
                    onChange={(e) => setExpenseReference(e.target.value)}
                    placeholder="e.g., INV-2026-0042"
                    className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-(--text-secondary)">
                      Description / Reason
                    </label>
                    <span className="text-[11px] text-(--text-muted)">
                      {expenseDescription.trim().length}/
                      {MAX_TREASURY_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    maxLength={MAX_TREASURY_DESCRIPTION_LENGTH}
                    disabled={recordingExpense}
                    value={expenseDescription}
                    onChange={(e) => setExpenseDescription(e.target.value)}
                    placeholder="Operational expense details..."
                    className="w-full rounded-xl border border-(--border) bg-(--surface-secondary)/40 px-3.5 py-2.5 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-(--border)">
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => setExpenseModalOpen(false)}
                    isDisabled={recordingExpense}
                    className="h-9.5 px-4 rounded-xl border-(--border) cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    isDisabled={recordingExpense}
                    className="h-9.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 !text-white font-semibold cursor-pointer"
                  >
                    {recordingExpense ? "Recording..." : "Record Expense"}
                  </Button>
                </div>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </div>
  );
}
