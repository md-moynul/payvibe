"use client";

import React from "react";
import Link from "next/link";
import { Card, Spinner } from "@heroui/react";
import {
  Wallet,
  Users,
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Vault,
} from "lucide-react";

interface IAdminStatsGridProps {
  totalBalance: number;
  mainBankCashBalance?: number;
  isTreasuryLoading?: boolean;
  isTreasuryError?: boolean;
  totalAccounts: number;
  activeAccounts: number;
  frozenAccounts: number;
  totalCustomers: number;
  verifiedCustomers: number;
  pendingKYC: number;
  totalDeposits?: number;
  totalWithdrawals?: number;
  totalTransactions?: number;
  pendingLoansCount?: number;
  isLoading?: boolean;
}

export default function AdminStatsGrid({
  totalBalance,
  mainBankCashBalance = 0,
  isTreasuryLoading = false,
  isTreasuryError = false,
  totalAccounts,
  activeAccounts,
  frozenAccounts,
  totalCustomers,
  verifiedCustomers,
  pendingKYC,
  totalDeposits = 0,
  totalWithdrawals = 0,
  totalTransactions = 0,
  pendingLoansCount = 0,
  isLoading,
}: IAdminStatsGridProps) {
  const kycRate =
    totalCustomers > 0
      ? Math.round((verifiedCustomers / totalCustomers) * 100)
      : 0;

  const activeRate =
    totalAccounts > 0
      ? Math.round((activeAccounts / totalAccounts) * 100)
      : 0;

  const netCashFlow = totalDeposits - totalWithdrawals;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Customer Balance */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-blue-500/25 bg-linear-to-br from-(--surface) via-(--surface) to-blue-500/5 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                Liabilities
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Total Customer Balance
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalBalance.toLocaleString("en-BD")}`
                )}
              </div>
              <p className="text-xs text-(--text-secondary) leading-snug">
                Combined balance across all customer accounts
              </p>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center justify-between gap-2">
            <span>Active Ledger Accounts</span>
            <span className="font-semibold text-(--text-primary) tabular-nums">
              {totalAccounts}
            </span>
          </div>
        </div>
      </Card>

      {/* 2. Main Bank Cash */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-[#635BFF]/30 bg-linear-to-br from-(--surface) via-(--surface) to-[#635BFF]/5 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#635BFF]/50 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF]">
                <Vault className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#635BFF]/25 bg-[#635BFF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#635BFF] dark:text-[#8B83FF] shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-[#635BFF] animate-pulse" />
                Treasury
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Main Bank Cash
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isTreasuryLoading ? (
                  <Spinner size="sm" color="current" />
                ) : isTreasuryError ? (
                  <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                    Unavailable
                  </span>
                ) : (
                  `৳${mainBankCashBalance.toLocaleString("en-BD")}`
                )}
              </div>
              <p className="text-xs text-(--text-secondary) leading-snug">
                Bank Treasury available cash
              </p>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) flex items-center justify-center">
            <Link
              href="/dashboard/admin/treasury"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/10 px-4 py-1.5 text-xs font-semibold text-[#635BFF] dark:text-[#8B83FF] hover:bg-[#635BFF] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 transition-all"
            >
              <span>View Treasury</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Card>

      {/* 3. Total Customer Profiles */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {kycRate}% KYC
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Total Customer Profiles
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  totalCustomers.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs flex items-center justify-between gap-2">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              {verifiedCustomers} Verified
            </span>
            <span
              className={
                pendingKYC > 0
                  ? "text-amber-600 dark:text-amber-400 font-medium"
                  : "text-(--text-muted)"
              }
            >
              {pendingKYC} Pending KYC
            </span>
          </div>
        </div>
      </Card>

      {/* 4. Active Deposit Accounts */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Landmark className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                {activeRate}% Active
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Active Deposit Accounts
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  activeAccounts.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center justify-between gap-2">
            <span>{totalAccounts} Total Created</span>
            {frozenAccounts > 0 ? (
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {frozenAccounts} Frozen
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                0 Restricted
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* 5. Pending Loan Applications */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${pendingLoansCount > 0
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  }`}
              >
                {pendingLoansCount > 0 ? (
                  <>
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Needs Review
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Clear
                  </>
                )}
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Pending Loan Applications
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  pendingLoansCount
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center">
            {pendingLoansCount > 0
              ? "Awaiting credit review & Admin decision"
              : "No pending loan applications"}
          </div>
        </div>
      </Card>

      {/* 6. Total Deposits Volume */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                Inflow
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Total Deposits Volume
              </p>
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalDeposits.toLocaleString("en-BD")}`
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center">
            Total completed customer deposits
          </div>
        </div>
      </Card>

      {/* 7. Total Withdrawals Volume */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full border border-rose-500/20 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                Outflow
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Total Withdrawals Volume
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalWithdrawals.toLocaleString("en-BD")}`
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center">
            Completed cash payouts &amp; debits
          </div>
        </div>
      </Card>

      {/* 8. Total Transactions */}
      <Card className="h-full group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                Ledger Events
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold text-(--text-primary) leading-snug">
                Total Transactions
              </p>
              <div className="text-2xl font-bold tracking-tight text-(--text-primary) tabular-nums">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  totalTransactions.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>

          <div className="min-h-[42px] pt-3 border-t border-(--border) text-xs text-(--text-muted) flex items-center justify-between gap-2">
            <span>Net Cash Flow</span>
            <span
              className={`font-semibold tabular-nums ${netCashFlow >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
                }`}
            >
              {netCashFlow >= 0 ? "+" : "-"}৳
              {Math.abs(netCashFlow).toLocaleString("en-BD")}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
