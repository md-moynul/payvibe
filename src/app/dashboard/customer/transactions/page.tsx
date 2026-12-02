"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RotateCcw, ArrowUpDown, Clock } from "lucide-react";
import CustomerTransactionHeader from "@/components/customer-transaction/CustomerTransactionHeader";
import CustomerBankingGuard from "@/components/customer-dashboard/CustomerBankingGuard";
import CustomerTransactionStats from "@/components/customer-transaction/CustomerTransactionStats";
import CustomerTransactionFilters from "@/components/customer-transaction/CustomerTransactionFilters";
import CustomerTransactionList from "@/components/customer-transaction/CustomerTransactionList";
import CustomerTransactionSkeleton from "@/components/customer-transaction/CustomerTransactionSkeleton";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import RequestsTable from "@/components/request/RequestsTable";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import { useGetRequestsQuery } from "@/redux/features/request/request.api";
import type { ITransaction } from "@/types/transaction.type";
import type { IAccount } from "@/types/account.type";

export default function CustomerTransactionsPage() {
  const router = useRouter();

  // Filter & Pagination States
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<"ledger" | "requests">("ledger");

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(null);

  // 1. Fetch Customer Accounts
  const { data: accountsData } = useGetAccountsQuery();
  const accounts = useMemo<IAccount[]>(
    () => (accountsData?.data as IAccount[] | undefined) ?? [],
    [accountsData],
  );

  // 2. Fetch Customer Requests (Deposit / Withdrawal requests)
  const { data: requestsData } = useGetRequestsQuery();
  const requests = useMemo(
    () => requestsData?.data ?? [],
    [requestsData],
  );

  // Compute effective search query for backend (combining search text or selected account)
  const apiSearch = useMemo(() => {
    if (search.trim()) return search.trim();
    if (selectedAccount !== "ALL") return selectedAccount;
    return undefined;
  }, [search, selectedAccount]);

  // 3. Fetch Transactions from API
  const {
    data: txnsData,
    isLoading,
    isError,
    refetch,
  } = useGetTransactionsQuery({
    search: apiSearch,
    type: type === "ALL" ? undefined : type,
    status: status === "ALL" ? undefined : status,
    from: fromDate || undefined,
    to: toDate || undefined,
    page,
    limit: 15,
  });

  const rawTransactions = useMemo<ITransaction[]>(
    () => txnsData?.data ?? [],
    [txnsData],
  );

  const totalPages = txnsData?.pagination?.totalPages ?? 1;
  const totalCount = txnsData?.pagination?.total ?? rawTransactions.length;

  // Account set for determining direction (credit vs debit)
  const accountNumbers = useMemo(
    () => new Set(accounts.map((a) => a.accountNumber)),
    [accounts],
  );

  // Apply Client-Side Account Filtering if user has selected a specific account and also entered custom search
  const filteredTransactions = useMemo(() => {
    let list = rawTransactions;
    if (selectedAccount !== "ALL") {
      list = list.filter(
        (t) =>
          t.senderAccount === selectedAccount ||
          t.receiverAccount === selectedAccount,
      );
    }
    return list;
  }, [rawTransactions, selectedAccount]);

  // Apply Sorting (Date or Amount)
  const sortedTransactions = useMemo(() => {
    const list = [...filteredTransactions];
    switch (sortBy) {
      case "date-asc":
        return list.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
      case "amount-desc":
        return list.sort(
          (a, b) => Number(b.amount ?? 0) - Number(a.amount ?? 0),
        );
      case "amount-asc":
        return list.sort(
          (a, b) => Number(a.amount ?? 0) - Number(b.amount ?? 0),
        );
      case "date-desc":
      default:
        return list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
    }
  }, [filteredTransactions, sortBy]);

  // Compute Inflow & Outflow stats
  const stats = useMemo(() => {
    let inflow = 0;
    let outflow = 0;

    for (const txn of filteredTransactions) {
      const amount = Number(txn.amount ?? 0);
      if (txn.status === "Completed") {
        if (
          txn.type === "Deposit" ||
          txn.type === "Loan Disbursement" ||
          (txn.receiverAccount && accountNumbers.has(txn.receiverAccount))
        ) {
          inflow += amount;
        } else {
          outflow += amount;
        }
      }
    }

    return {
      inflow,
      outflow,
      totalRecords: totalCount,
      filteredCount: sortedTransactions.length,
    };
  }, [filteredTransactions, sortedTransactions.length, totalCount, accountNumbers]);

  const hasActiveFilters =
    Boolean(search) ||
    type !== "ALL" ||
    status !== "ALL" ||
    selectedAccount !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    sortBy !== "date-desc";

  const handleResetFilters = () => {
    setSearch("");
    setType("ALL");
    setStatus("ALL");
    setSelectedAccount("ALL");
    setFromDate("");
    setToDate("");
    setSortBy("date-desc");
    setPage(1);
  };

  const hasActiveAccount = useMemo(
    () => accounts.some((acc) => acc.status === "Active"),
    [accounts],
  );

  return (
    <CustomerBankingGuard requireActiveAccount={false}>
      <div className="mx-auto max-w-7xl space-y-6">
      {/* 1. Page Header & Quick Shortcuts */}
      <CustomerTransactionHeader isRestricted={!hasActiveAccount} />

      {/* 2. Loading State */}
      {isLoading ? (
        <CustomerTransactionSkeleton />
      ) : isError ? (
        /* Error Alert */
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center space-y-3">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-(--text-primary)">
              Failed to Load Transaction History
            </h2>
            <p className="text-xs text-(--text-secondary) max-w-md mx-auto">
              We encountered an issue retrieving your ledger records. Please verify your connection or retry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-4 py-2 text-xs font-semibold hover:bg-(--surface-secondary) transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry Query</span>
          </button>
        </div>
      ) : (
        /* Loaded Content */
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <CustomerTransactionStats
            inflow={stats.inflow}
            outflow={stats.outflow}
            totalRecords={stats.totalRecords}
            filteredCount={stats.filteredCount}
          />

          {/* Navigation View Tabs (Ledger vs Pending Requests) */}
          <div className="flex items-center gap-2 border-b border-(--border) pb-2 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("ledger")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                activeTab === "ledger"
                  ? "bg-(--primary) text-white shadow-xs"
                  : "bg-(--surface-secondary)/50 text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--surface-secondary)"
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Settled Ledger ({totalCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("requests")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                activeTab === "requests"
                  ? "bg-(--primary) text-white shadow-xs"
                  : "bg-(--surface-secondary)/50 text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--surface-secondary)"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Pending Requests ({requests.length})</span>
            </button>
          </div>

          {activeTab === "ledger" ? (
            <div className="space-y-4">
              {/* Comprehensive Filter Bar */}
              <CustomerTransactionFilters
                search={search}
                type={type}
                status={status}
                selectedAccount={selectedAccount}
                fromDate={fromDate}
                toDate={toDate}
                sortBy={sortBy}
                accounts={accounts}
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
                onAccountChange={(val) => {
                  setSelectedAccount(val);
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
                onSortByChange={(val) => {
                  setSortBy(val);
                }}
                onReset={handleResetFilters}
              />

              {/* Transactions Ledger (Desktop Table + Mobile Cards) */}
              <CustomerTransactionList
                transactions={sortedTransactions}
                accounts={accounts}
                isLoading={isLoading}
                page={page}
                totalPages={totalPages}
                totalCount={totalCount}
                onPageChange={(nextPage) => setPage(nextPage)}
                onViewReceipt={(txn) => setSelectedReceipt(txn)}
                onResetFilters={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          ) : (
            /* Pending Deposit & Withdrawal Requests View */
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-xs">
                <div>
                  <h2 className="text-base font-bold text-(--text-primary)">
                    Deposit &amp; Withdrawal Processing Queue
                  </h2>
                  <p className="text-xs text-(--text-secondary)">
                    Real-time status updates on submitted deposit and withdrawal authorization requests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/customer/deposits-withdrawals")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface-secondary)/60 text-(--text-primary) hover:bg-(--surface-secondary) px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer w-fit shadow-2xs"
                >
                  <span>Deposit &amp; Withdrawal Hub</span>
                </button>
              </div>

              <RequestsTable requests={requests} headerVariant="primary" />
            </div>
          )}
        </div>
      )}

      {/* Transaction Digital Receipt Modal */}
      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
      </div>
    </CustomerBankingGuard>
  );
}
