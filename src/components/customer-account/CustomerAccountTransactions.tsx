"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Search,
  ExternalLink,
  History,
  CheckCircle2,
  Clock,
  AlertCircle,
  Receipt,
  X,
} from "lucide-react";
import type { ITransaction } from "@/types/transaction.type";
import type { IAccount } from "@/types/account.type";

interface ICustomerAccountTransactionsProps {
  account: IAccount;
  transactions: ITransaction[];
  isLoading?: boolean;
  onViewReceipt: (txn: ITransaction) => void;
}

export default function CustomerAccountTransactions({
  account,
  transactions,
  isLoading,
  onViewReceipt,
}: ICustomerAccountTransactionsProps) {
  const [search, setSearch] = useState("");

  // Filter transactions specifically for this account
  const accountTransactions = useMemo(() => {
    if (!account?.accountNumber) return [];
    const accNum = account.accountNumber;
    return transactions.filter((t) => {
      const isSender = t.senderAccount === accNum;
      const isReceiver = t.receiverAccount === accNum;
      // In case deposit or withdrawal transaction doesn't explicitly store both:
      return isSender || isReceiver;
    });
  }, [transactions, account]);

  // Apply search query filter
  const filteredTransactions = useMemo(() => {
    if (!search.trim()) return accountTransactions;
    const q = search.toLowerCase().trim();
    return accountTransactions.filter(
      (t) =>
        (t.transactionId || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        (t.type || "").toLowerCase().includes(q) ||
        (t.senderAccount || "").toLowerCase().includes(q) ||
        (t.receiverAccount || "").toLowerCase().includes(q),
    );
  }, [accountTransactions, search]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case "Pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            <Clock className="h-3 w-3" />
            Pending
          </span>
        );
      case "Failed":
      case "Flagged":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
            <AlertCircle className="h-3 w-3" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Account Activity Ledger
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Real-time transaction history for account{" "}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {account.accountNumber}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search activity..."
              className="h-8 w-44 sm:w-56 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <Link
            href="/dashboard/customer/transactions"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline whitespace-nowrap"
          >
            <span>Full History</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-2 py-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center space-y-3">
          <div className="flex h-10 w-10 mx-auto items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--text-muted)]">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {search
                ? "No matching transactions found"
                : "No transactions on this account yet"}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm mx-auto">
              {search
                ? `No transactions matched "${search}". Try searching by another keyword.`
                : "When deposits, transfers, or withdrawals occur on this account, they will appear here in real time."}
            </p>
          </div>
          {!search && (
            <div className="flex justify-center gap-2 pt-1">
              <Link
                href="/dashboard/customer/deposits-withdrawals/deposits"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white px-3 py-1.5 text-xs font-semibold shadow-xs hover:bg-[var(--primary-hover)] transition-all"
              >
                <ArrowDownLeft className="h-3.5 w-3.5" />
                <span>Make a Deposit</span>
              </Link>
              <Link
                href="/dashboard/customer/transfers"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)] transition-all"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>Transfer Money</span>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-3 text-white rounded-l-lg">Type / Reference</th>
                <th className="py-2.5 px-3 text-white">Counterparty</th>
                <th className="py-2.5 px-3 text-white">Date</th>
                <th className="py-2.5 px-3 text-white">Status</th>
                <th className="py-2.5 px-3 text-right text-white rounded-r-lg">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60">
              {filteredTransactions.slice(0, 10).map((txn) => {
                const isDebit =
                  txn.type === "Withdrawal" ||
                  (txn.type === "Transfer" &&
                    txn.senderAccount === account.accountNumber);
                const isCredit =
                  txn.type === "Deposit" ||
                  (txn.type === "Transfer" &&
                    txn.receiverAccount === account.accountNumber);

                return (
                  <tr
                    key={txn.id || txn.transactionId}
                    onClick={() => onViewReceipt(txn)}
                    className="group cursor-pointer hover:bg-[var(--surface-secondary)]/50 transition-colors"
                  >
                    {/* Type and Ref */}
                    <td className="py-3 pl-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                            isCredit
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">
                            {txn.type}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-muted)]">
                            {txn.transactionId}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Counterparty / Details */}
                    <td className="py-3 text-[var(--text-secondary)]">
                      {txn.type === "Deposit" ? (
                        <span>Cash / Bank Deposit</span>
                      ) : txn.type === "Withdrawal" ? (
                        <span>Cash Out / ATM</span>
                      ) : isDebit ? (
                        <span>To: {txn.receiverAccount || "External Account"}</span>
                      ) : (
                        <span>From: {txn.senderAccount || "External Account"}</span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="py-3 text-[var(--text-muted)]">
                      {txn.createdAt
                        ? new Date(txn.createdAt).toLocaleDateString("en-BD", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Recent"}
                    </td>

                    {/* Status */}
                    <td className="py-3">{getStatusBadge(txn.status)}</td>

                    {/* Amount */}
                    <td className="py-3 pr-2 text-right">
                      <span
                        className={`font-semibold ${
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer view all link */}
      <div className="pt-2 flex items-center justify-between text-xs text-[var(--text-muted)] border-t border-[var(--border)]">
        <span>Showing up to 10 recent transactions for this account</span>
        <Link
          href="/dashboard/customer/transactions"
          className="font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1"
        >
          <span>All Transactions</span>
          <ArrowLeftRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
