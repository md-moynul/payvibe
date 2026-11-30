"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  CreditCard,
  Landmark,
  Receipt,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import type { ITransaction } from "@/types/transaction.type";
import type { IAccount } from "@/types/account.type";

interface ICustomerTransactionListProps {
  transactions: ITransaction[];
  accounts: IAccount[];
  isLoading?: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  onViewReceipt: (txn: ITransaction) => void;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
}

export default function CustomerTransactionList({
  transactions,
  accounts,
  isLoading,
  page,
  totalPages,
  totalCount,
  onPageChange,
  onViewReceipt,
  onResetFilters,
  hasActiveFilters,
}: ICustomerTransactionListProps) {
  const accountNumbers = React.useMemo(
    () => new Set(accounts.map((a) => a.accountNumber)),
    [accounts],
  );

  const getTransactionDirection = (txn: ITransaction) => {
    if (txn.type === "Deposit" || txn.type === "Loan Disbursement") {
      return { isCredit: true, label: "Deposit / Inflow" };
    }
    if (txn.type === "Withdrawal" || txn.type === "Loan Repayment") {
      return { isCredit: false, label: "Withdrawal / Outflow" };
    }
    if (txn.receiverAccount && accountNumbers.has(txn.receiverAccount)) {
      return { isCredit: true, label: "Transfer Received" };
    }
    if (txn.senderAccount && accountNumbers.has(txn.senderAccount)) {
      return { isCredit: false, label: "Transfer Sent" };
    }
    // Fallback: Default to credit if receiver is present without sender
    return { isCredit: !txn.senderAccount, label: txn.type || "Transaction" };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case "Pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <Clock className="h-3 w-3" />
            Pending
          </span>
        );
      case "Failed":
      case "Flagged":
      case "Reversed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
            <AlertCircle className="h-3 w-3" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            {status}
          </span>
        );
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Deposit":
        return ArrowDownLeft;
      case "Withdrawal":
        return ArrowUpRight;
      case "Transfer":
        return ArrowLeftRight;
      case "Loan Disbursement":
        return Landmark;
      case "Loan Repayment":
        return CreditCard;
      default:
        return ArrowLeftRight;
    }
  };

  // Loading Skeleton State
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 animate-pulse">
          <div className="flex justify-between items-center pb-3 border-b border-[var(--border)]">
            <div className="h-5 w-40 rounded-lg bg-[var(--surface-secondary)]" />
            <div className="h-5 w-24 rounded-lg bg-[var(--surface-secondary)]" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/60"
            />
          ))}
        </div>
      </div>
    );
  }

  // Empty State
  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-4">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <Receipt className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {hasActiveFilters
              ? "No Transactions Match Your Filters"
              : "No Transaction History Found"}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {hasActiveFilters
              ? "Try adjusting your search keywords, clearing date ranges, or selecting all transaction types."
              : "When you send money, receive transfers, or make deposits, your ledger records will appear here in real time."}
          </p>
        </div>

        <div className="flex justify-center gap-2 pt-1">
          {hasActiveFilters && onResetFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-secondary)] transition-all cursor-pointer shadow-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset All Filters</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/dashboard/customer/transfers"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white px-4 py-2 text-xs font-semibold hover:bg-[var(--primary-hover)] transition-all cursor-pointer shadow-xs"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Send Money</span>
              </Link>
              <Link
                href="/dashboard/customer/deposits-withdrawals/deposits"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-secondary)] transition-all cursor-pointer shadow-xs"
              >
                <ArrowDownLeft className="h-3.5 w-3.5" />
                <span>Deposit Funds</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Desktop Table View (Hidden on mobile) */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-5 py-3.5 text-white whitespace-nowrap">Transaction ID / Type</th>
                <th className="px-5 py-3.5 text-white whitespace-nowrap">Counterparty Routing</th>
                <th className="px-5 py-3.5 text-white whitespace-nowrap">Date &amp; Time</th>
                <th className="px-5 py-3.5 text-white whitespace-nowrap">Status</th>
                <th className="px-5 py-3.5 text-white whitespace-nowrap text-right">Amount</th>
                <th className="px-5 py-3.5 text-right text-white whitespace-nowrap">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60">
              {transactions.map((txn) => {
                const { isCredit } = getTransactionDirection(txn);
                const IconComponent = getTypeIcon(txn.type);

                return (
                  <tr
                    key={txn.id || txn.transactionId}
                    className="hover:bg-[var(--surface-secondary)]/40 transition-colors"
                  >
                    {/* Txn ID & Type */}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${
                            isCredit
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            {txn.type}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-muted)] select-all">
                            {txn.transactionId}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Routing Details */}
                    <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {txn.type === "Deposit" ? (
                        <span className="font-medium">Direct Bank / Cash Inflow</span>
                      ) : txn.type === "Withdrawal" ? (
                        <span className="font-medium">Bank Cash Out / ATM</span>
                      ) : (
                        <div className="space-y-0.5">
                          {txn.senderAccount && (
                            <div className="flex items-center gap-1 text-[11px]">
                              <span className="text-[var(--text-muted)] w-8">From:</span>
                              <span className="font-mono font-semibold text-[var(--text-primary)]">
                                {txn.senderAccount}
                              </span>
                            </div>
                          )}
                          {txn.receiverAccount && (
                            <div className="flex items-center gap-1 text-[11px]">
                              <span className="text-[var(--text-muted)] w-8">To:</span>
                              <span className="font-mono font-semibold text-[var(--text-primary)]">
                                {txn.receiverAccount}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-5 py-3.5 text-xs whitespace-nowrap text-[var(--text-muted)]">
                      {txn.createdAt ? (
                        <div className="space-y-0.5">
                          <p className="font-medium text-[var(--text-primary)]">
                            {new Date(txn.createdAt).toLocaleDateString("en-BD", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {new Date(txn.createdAt).toLocaleTimeString("en-BD", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {getStatusBadge(txn.status)}
                    </td>

                    {/* Amount */}
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <span
                        className={`font-bold text-sm ${
                          isCredit
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {isCredit ? "+" : "-"}৳
                        {Number(txn.amount ?? 0).toLocaleString("en-BD", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(txn)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-medium transition-all cursor-pointer shadow-2xs"
                      >
                        <Receipt className="h-3.5 w-3.5 text-[var(--primary)]" />
                        <span>Receipt</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Mobile Responsive Card List (Visible only on mobile screens) */}
      <div className="md:hidden space-y-3">
        {transactions.map((txn) => {
          const { isCredit } = getTransactionDirection(txn);
          const IconComponent = getTypeIcon(txn.type);

          return (
            <div
              key={txn.id || txn.transactionId}
              onClick={() => onViewReceipt(txn)}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs space-y-3 cursor-pointer active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${
                      isCredit
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <IconComponent className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-xs text-[var(--text-primary)]">
                      {txn.type}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {txn.createdAt
                        ? new Date(txn.createdAt).toLocaleDateString("en-BD", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Recent"}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className={`font-bold text-sm ${
                      isCredit
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {isCredit ? "+" : "-"}৳
                    {Number(txn.amount ?? 0).toLocaleString("en-BD", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                  <div className="mt-0.5">{getStatusBadge(txn.status)}</div>
                </div>
              </div>

              {/* Counterparty & Action on Mobile */}
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]/70 text-[11px]">
                <span className="font-mono text-[var(--text-muted)] select-all truncate max-w-[60%]">
                  {txn.transactionId}
                </span>

                <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
                  <span>View Receipt</span>
                  <Receipt className="h-3 w-3" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)] px-1 pt-2">
        <div className="flex items-center gap-1.5">
          <span>
            Page <strong className="text-[var(--text-primary)]">{page}</strong> of{" "}
            <strong className="text-[var(--text-primary)]">{totalPages}</strong>
          </span>
          <span>•</span>
          <span>
            <strong className="text-[var(--text-primary)]">{totalCount}</strong> total records
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={`inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 font-medium transition-all ${
              page <= 1
                ? "bg-[var(--surface-secondary)]/30 text-[var(--text-muted)] opacity-50 cursor-not-allowed"
                : "bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer shadow-xs"
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className={`inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 font-medium transition-all ${
              page >= totalPages
                ? "bg-[var(--surface-secondary)]/30 text-[var(--text-muted)] opacity-50 cursor-not-allowed"
                : "bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer shadow-xs"
            }`}
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
