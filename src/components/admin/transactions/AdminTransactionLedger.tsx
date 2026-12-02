"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  CardContent,
  Chip,
} from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  type IAdminAuditTransaction,
  useGetAdminTransactionsQuery,
} from "@/redux/features/admin/admin.api";
import AdminTransactionDetailsModal from "./AdminTransactionDetailsModal";

const TRANSACTION_TYPE_OPTIONS = [
  { label: "All Types", value: "ALL" },
  { label: "Deposit", value: "Deposit" },
  { label: "Withdrawal", value: "Withdrawal" },
  { label: "Transfer", value: "Transfer" },
  { label: "Fund Transfer", value: "Fund Transfer" },
  { label: "Loan Disbursement", value: "Loan Disbursement" },
  { label: "Loan Repayment", value: "Loan Repayment" },
  { label: "Opening Balance", value: "Opening Balance" },
];

const TRANSACTION_STATUS_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Completed", value: "Completed" },
  { label: "Pending", value: "Pending" },
  { label: "Flagged", value: "Flagged" },
  { label: "Failed", value: "Failed" },
  { label: "Reversed", value: "Reversed" },
];

const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Oldest First", value: "oldest" },
  { label: "Amount: High to Low", value: "amount-high" },
  { label: "Amount: Low to High", value: "amount-low" },
];

const PAGE_SIZE = 10;

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function formatDateTime(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
    timeZoneName: "short",
  });
}

function getStatusColor(status: string) {
  if (status === "Flagged" || status === "Failed" || status === "Reversed") {
    return "danger" as const;
  }
  if (status === "Completed") return "success" as const;
  if (status === "Pending") return "warning" as const;
  return "default" as const;
}

function getEndpointErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("data" in error)) return;
  const data = error.data;
  if (!data || typeof data !== "object" || !("message" in data)) return;
  return typeof data.message === "string" ? data.message : undefined;
}

function isAuthorizationError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("status" in error)) return false;
  return error.status === 401 || error.status === 403;
}

export default function AdminTransactionLedger() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedTransactionId, setSelectedTransactionId] = useState<
    string | null
  >(null);

  const { currentData, error, isFetching, isError, refetch } =
    useGetAdminTransactionsQuery({
      search: search.trim() || undefined,
      type: type !== "ALL" ? type : undefined,
      status: status !== "ALL" ? status : undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    });

  const authorizationError = isAuthorizationError(error);
  const endpointErrorMessage = getEndpointErrorMessage(error);

  useEffect(() => {
    if (!authorizationError) return;
    const timeout = window.setTimeout(() => setSelectedTransactionId(null), 0);
    return () => window.clearTimeout(timeout);
  }, [authorizationError]);

  const isPending = isFetching && !currentData;
  const transactions = useMemo<IAdminAuditTransaction[]>(
    () => currentData?.data ?? [],
    [currentData],
  );
  const selectedTransaction =
    transactions.find((transaction) => transaction.id === selectedTransactionId) ??
    null;

  const summary = currentData?.summary ?? {
    totalTransactions: 0,
    totalVolume: 0,
    completedCount: 0,
    pendingCount: 0,
    flaggedCount: 0,
  };

  const pagination = currentData?.pagination ?? {
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    type !== "ALL" ||
    status !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    sort !== "newest";

  const handleResetFilters = () => {
    setSelectedTransactionId(null);
    setSearch("");
    setType("ALL");
    setStatus("ALL");
    setFromDate("");
    setToDate("");
    setSort("newest");
    setPage(1);
  };

  const kpiCards = [
    {
      label: "Total Transactions",
      value: summary.totalTransactions.toLocaleString("en-BD"),
      subtext: "Matched audit records",
      icon: ArrowLeftRight,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Total Volume",
      value: formatBdt(summary.totalVolume),
      subtext: "Gross ledger throughput",
      icon: Banknote,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Completed",
      value: summary.completedCount.toLocaleString("en-BD"),
      subtext: "Settled transactions",
      icon: CheckCircle2,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Pending",
      value: summary.pendingCount.toLocaleString("en-BD"),
      subtext: "In-flight or awaiting",
      icon: Clock,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Flagged",
      value: summary.flaggedCount.toLocaleString("en-BD"),
      subtext: "Marked for compliance",
      icon: ShieldAlert,
      badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Transaction Audit Ledger
            </h1>
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="gap-1 font-semibold text-[11px]"
            >
              <Lock className="h-3 w-3" />
              <span>Read-Only Audit</span>
            </Chip>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            System-wide immutable ledger visibility across deposits,
            withdrawals, transfers, and loan settlements.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onPress={() => refetch()}
          isDisabled={isFetching}
          className="gap-1.5 font-medium self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* 5 Real-Data KPI Cards */}
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm"
            >
              <CardContent className="flex flex-row items-center gap-3.5 p-0 animate-pulse">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-muted/60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 rounded bg-muted/60" />
                  <div className="h-6 w-20 rounded bg-muted/80" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : currentData ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpiCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.label}
                className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
              >
                <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.badgeClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-muted-foreground truncate">
                      {item.label}
                    </span>
                    <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums truncate">
                      {item.value}
                    </span>
                    <span className="block text-[11px] text-muted-foreground/80 truncate">
                      {item.subtext}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* Error State */}
      {isError && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load transaction audit ledger</AlertTitle>
            <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>
                {authorizationError
                  ? "Your Admin session is unauthorized or has expired. Please sign in again."
                  : endpointErrorMessage ||
                    "Unable to load the transaction audit ledger."}
              </span>
              <Button size="sm" variant="outline" onPress={() => refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </AlertContent>
        </Alert>
      )}

      {/* Server-side Search, Type, Status, Date Range & Sort Toolbar */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) p-2.5 sm:p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Filter className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-card animate-pulse" />
            )}
          </div>

          {/* Search Input */}
          <div className="relative min-w-55 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, customer name, email, or account number..."
              className="h-10 w-full rounded-xl border border-(--border) bg-background pl-9 pr-8 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground/70 hover:border-border focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTransactionId(null);
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={type}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setType(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by transaction type"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {TRANSACTION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Status Filter */}
          <div className="relative w-full sm:w-36 shrink-0">
            <select
              value={status}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by transaction status"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {TRANSACTION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Date Range */}
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="h-10 rounded-xl border border-(--border) bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-[#635BFF]"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="h-10 rounded-xl border border-(--border) bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-[#635BFF]"
            />
          </div>
          <span className="text-[11px] text-muted-foreground">
            Date filters and timestamps use Dhaka time
          </span>

          {/* Sort */}
          <div className="relative w-full sm:w-44 shrink-0">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => {
                setSelectedTransactionId(null);
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort transactions"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-8 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {hasActiveFilters && (
            <Button
              size="sm"
              variant="ghost"
              onPress={handleResetFilters}
              className="h-10 gap-1.5 px-3 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </Card>

      {/* Read-Only Audit Ledger Table */}
      {isPending ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : isError ? null : !currentData ? null : transactions.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No transactions found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try adjusting your search query, transaction type, status, or date
            range filters.
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Transaction ID
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Customer
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Account Number
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Type
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Amount
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Transaction Date
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Reference
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {transactions.map((txn) => {
                  const isCredit =
                    txn.type === "Deposit" ||
                    txn.type === "Opening Balance" ||
                    txn.type === "Loan Disbursement";

                  return (
                    <tr
                      key={txn.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-bold text-foreground">
                        {txn.transactionId}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate max-w-37.5">
                            {txn.customerName}
                          </p>
                          {txn.customerEmail && (
                            <p className="text-[11px] text-muted-foreground truncate max-w-37.5">
                              {txn.customerEmail}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                        {txn.accountNumber || "—"}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                          {isCredit ? (
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : txn.type === "Withdrawal" ? (
                            <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <ArrowLeftRight className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          )}
                          <span>{txn.type}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap font-bold text-foreground tabular-nums">
                        {formatBdt(txn.amount)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(txn.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={getStatusColor(txn.status)}
                            className="font-semibold text-[11px]"
                          >
                            {txn.status}
                          </Chip>
                          {txn.flagged && (
                            <Chip
                              size="sm"
                              variant="soft"
                              color="danger"
                              className="font-semibold text-[11px]"
                            >
                              Flagged
                            </Chip>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-muted-foreground max-w-37.5 truncate">
                        {txn.reference}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onPress={() => setSelectedTransactionId(txn.id)}
                          className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-medium cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Inspect</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>
              –
              <span className="font-semibold text-foreground">
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.total,
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {pagination.total}
              </span>{" "}
              records
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page <= 1}
                onPress={() => {
                  setSelectedTransactionId(null);
                  setPage(Math.max(1, pagination.page - 1));
                }}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Button>
              <span className="px-2 text-xs font-semibold text-foreground tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page >= pagination.totalPages}
                onPress={() => {
                  setSelectedTransactionId(null);
                  setPage(Math.min(pagination.totalPages, pagination.page + 1));
                }}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      <AdminTransactionDetailsModal
        key={selectedTransactionId ?? "closed"}
        transaction={authorizationError ? null : selectedTransaction}
        onClose={() => setSelectedTransactionId(null)}
      />
    </div>
  );
}
