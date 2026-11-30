"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Receipt,
  Landmark,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Chip } from "@heroui/react";
import type { ITransaction } from "@/types/transaction.type";
import type { ILoan } from "@/types/loan.type";

interface ICustomerRecentActivityProps {
  transactions: ITransaction[];
  loans: ILoan[];
  onViewReceipt: (txn: ITransaction) => void;
}

const formatCurrency = (amount: number) => {
  return `৳${Number(amount ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function CustomerRecentActivity({
  transactions,
  loans,
  onViewReceipt,
}: ICustomerRecentActivityProps) {
  const recentTxns = transactions.slice(0, 5);
  const activeOrPendingLoans = loans.slice(0, 3);

  const getTxnTypeBadge = (type: string) => {
    switch (type) {
      case "Deposit":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <ArrowDownLeft className="h-3 w-3" />
            Deposit
          </span>
        );
      case "Withdrawal":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            <ArrowUpRight className="h-3 w-3" />
            Withdrawal
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/20 bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
            <ArrowLeftRight className="h-3 w-3" />
            Transfer
          </span>
        );
    }
  };

  const getStatusChip = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
      case "active":
      case "approved":
        return (
          <Chip
            size="sm"
            variant="soft"
            color="success"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              {status}
            </span>
          </Chip>
        );
      case "pending":
      case "processing":
        return (
          <Chip
            size="sm"
            variant="soft"
            color="warning"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {status}
            </span>
          </Chip>
        );
      default:
        return (
          <Chip
            size="sm"
            variant="soft"
            color="danger"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <XCircle className="h-3 w-3" />
              {status || "Failed"}
            </span>
          </Chip>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      {/* 1. Recent Transactions Ledger (Spans 2 columns) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs transition-all lg:col-span-2">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Recent Transactions
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Real-time audit log of your recent deposits, transfers, and withdrawals
            </p>
          </div>
          <Link
            href="/dashboard/customer/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTxns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)] mb-3">
              <Clock className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No recent activity
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
              When you deposit funds, send transfers, or make withdrawals, they will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] text-sm">
            {recentTxns.map((txn) => {
              const isPositive = txn.type === "Deposit";
              return (
                <div
                  key={txn.id || txn.transactionId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-xl transition-colors hover:bg-[var(--surface-secondary)]/50"
                >
                  {/* Left: ID & Details */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                        {txn.transactionId}
                      </span>
                      {getTxnTypeBadge(txn.type)}
                      {getStatusChip(txn.status)}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {txn.description ||
                        (txn.createdAt
                          ? new Date(txn.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Financial transaction")}
                    </p>
                  </div>

                  {/* Right: Amount & Receipt Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        isPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {isPositive ? "+" : "-"}
                      {formatCurrency(Number(txn.amount ?? 0))}
                    </span>

                    <button
                      type="button"
                      onClick={() => onViewReceipt(txn)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] text-xs font-medium transition-colors cursor-pointer"
                      title="View transaction receipt"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Receipt</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Loans & Credit Summary (Spans 1 column) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs transition-all space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Credit Facilities
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Active loans and applications
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/customer/loans"
            className="text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            Manage
          </Link>
        </div>

        {activeOrPendingLoans.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-xs text-[var(--text-muted)]">
              You currently have no active or pending loan applications.
            </p>
            <Link
              href="/dashboard/customer/loans"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              <span>Explore Loan Options</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {activeOrPendingLoans.map((loan) => (
              <div
                key={loan.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {loan.loanType || "Personal Loan"}
                  </span>
                  {getStatusChip(loan.status)}
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Requested Amount</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatCurrency(loan.requestedAmount)}
                  </span>
                </div>

                {loan.remainingBalance !== undefined && (
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>Remaining Due</span>
                    <span className="font-bold text-[var(--primary)]">
                      {formatCurrency(loan.remainingBalance)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border)]">
          <Link
            href="/dashboard/customer/loans"
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-secondary)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <span>Apply for New Financing</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
