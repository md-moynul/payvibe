"use client";

import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  Chip,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowLeftRight,
  Flag,
  Layers,
  RefreshCw,
} from "lucide-react";
import TransactionFilters from "@/components/transaction/TransactionFilters";
import TransactionsTable from "@/components/transaction/TransactionsTable";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import FlagTransactionModal from "@/components/transaction/FlagTransactionModal";
import {
  useGetTransactionsQuery,
  useUpdateTransactionMutation,
} from "@/redux/features/transaction/transaction.api";
import type { ITransaction } from "@/types/transaction.type";

export default function StaffTransactionsPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(
    null,
  );
  const [transactionToFlag, setTransactionToFlag] =
    useState<ITransaction | null>(null);

  const { data, isLoading, isError, refetch } = useGetTransactionsQuery({
    search,
    type,
    status,
    from: fromDate || undefined,
    to: toDate || undefined,
    page,
    limit: 10,
  });

  const [updateTransaction, { isLoading: isUpdating }] =
    useUpdateTransactionMutation();

  const transactions = useMemo<ITransaction[]>(
    () => data?.data ?? [],
    [data],
  );
  const totalPages = data?.pagination?.totalPages ?? 1;
  const totalCount = data?.pagination?.total ?? transactions.length;
  const flaggedOnPage = useMemo(
    () =>
      transactions.filter((t) => Boolean(t.flagged || t.status === "Flagged"))
        .length,
    [transactions],
  );

  const handleResetFilters = () => {
    setSearch("");
    setType("ALL");
    setStatus("ALL");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleConfirmFlag = async ({
    id,
    flagReason,
  }: {
    id: string;
    flagReason: string;
  }) => {
    try {
      const res = await updateTransaction({
        id,
        flagged: true,
        flagReason,
      }).unwrap();

      toast.success(res.message || "Transaction flagged for Admin review.");
      setTransactionToFlag(null);
      await refetch();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to flag transaction.";
      toast.danger(message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="font-semibold bg-[var(--primary-soft)] text-[var(--primary)]"
            >
              Staff Portal
            </Chip>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Transaction Monitoring &amp; Review
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Search by Transaction ID, filter by type or date, inspect receipts,
            and flag suspicious activity for Admin review.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onPress={() => refetch()}
          isDisabled={isLoading}
          className="gap-2 rounded-xl border-[var(--border)] font-semibold h-10 px-4 shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Monitoring Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Matching Transactions
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
                {totalCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Filtered ledger results
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Flag className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Flagged (Current Page)
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums truncate">
                {flaggedOnPage}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Marked for Admin review
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Current Page
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
                {page} / {totalPages}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Paginated audit view
              </span>
            </div>
          </div>
        </Card>
      </div>

      <TransactionFilters
        search={search}
        type={type}
        status={status}
        fromDate={fromDate}
        toDate={toDate}
        showStatusFilter
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onTypeChange={(val) => {
          setType(val);
          setPage(1);
        }}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
        }}
        onFromDateChange={(val) => {
          setFromDate(val);
          setPage(1);
        }}
        onToDateChange={(val) => {
          setToDate(val);
          setPage(1);
        }}
        onReset={handleResetFilters}
      />

      {isLoading ? (
        <Card className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <Spinner size="md" color="accent" />
          <span className="text-sm text-[var(--text-muted)]">
            Loading transactions...
          </span>
        </Card>
      ) : isError ? (
        <Alert status="danger" className="rounded-2xl">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load transactions</AlertTitle>
            <AlertDescription>
              Please verify your Bank Staff session permissions and try again.
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : (
        <TransactionsTable
          transactions={transactions}
          canFlagTransaction
          isProcessing={isUpdating}
          page={page}
          totalPages={totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          onViewReceipt={(txn) => setSelectedReceipt(txn)}
          onFlagTransaction={(txn) => setTransactionToFlag(txn)}
          headerVariant="primary"
        />
      )}

      <FlagTransactionModal
        transaction={transactionToFlag}
        isSubmitting={isUpdating}
        onClose={() => setTransactionToFlag(null)}
        onConfirmFlag={handleConfirmFlag}
      />

      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
