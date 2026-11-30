"use client";

import React from "react";
import { Card, Spinner } from "@heroui/react";
import {
  Wallet,
  Users,
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Clock,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

interface IAdminStatsGridProps {
  totalBalance: number;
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
      {/* 1. Total Bank Liquidity (Primary Core Reserve) */}
      <Card className="group relative overflow-hidden rounded-2xl border border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/5 p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Total Bank Liquidity
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                  Core Reserve
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalBalance.toLocaleString("en-BD")}`
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
            <span>Active Ledger Accounts</span>
            <span className="font-semibold text-foreground tabular-nums">
              {totalAccounts}
            </span>
          </div>
        </div>
      </Card>

      {/* 2. Total Customers */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Total Customer Profiles
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  {kycRate}% KYC
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  totalCustomers.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              {verifiedCustomers} Verified
            </span>
            <span className={pendingKYC > 0 ? "text-amber-600 dark:text-amber-400 font-medium" : "text-muted-foreground"}>
              {pendingKYC} Pending KYC
            </span>
          </div>
        </div>
      </Card>

      {/* 3. Active Bank Accounts */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Active Deposit Accounts
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {activeRate}% Active
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  activeAccounts.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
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

      {/* 4. Pending Loan Applications */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Pending Loan Applications
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                    pendingLoansCount > 0
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {pendingLoansCount > 0 ? (
                    <>
                      <AlertTriangle className="h-3 w-3" /> Needs Review
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Clear
                    </>
                  )}
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  pendingLoansCount
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground truncate">
            {pendingLoansCount > 0
              ? "Awaiting credit review & Admin decision"
              : "No pending loan applications"}
          </div>
        </div>
      </Card>

      {/* 5. Total Inflow (Deposits) */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Total Deposits Volume
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  Inflow
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalDeposits.toLocaleString("en-BD")}`
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground truncate">
            Total completed customer deposits
          </div>
        </div>
      </Card>

      {/* 6. Total Outflow (Withdrawals) */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Total Withdrawals Volume
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                  Outflow
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  `৳${totalWithdrawals.toLocaleString("en-BD")}`
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground truncate">
            Completed cash payouts &amp; debits
          </div>
        </div>
      </Card>

      {/* 7. Total Transactions & Velocity */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Total Transactions
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                  Ledger Events
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {isLoading ? (
                  <Spinner size="sm" color="current" />
                ) : (
                  totalTransactions.toLocaleString("en-BD")
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
            <span>Net Cash Flow:</span>
            <span
              className={`font-semibold tabular-nums ${
                netCashFlow >= 0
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

      {/* 8. System Security & Audit */}
      <Card className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-md">
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                frozenAccounts === 0
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {frozenAccounts === 0 ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  Security Governance
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                    frozenAccounts === 0
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {frozenAccounts === 0 ? "Operational" : "Watch"}
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums truncate">
                {frozenAccounts === 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Bank-Grade
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">
                    {frozenAccounts} Restricted
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground truncate">
            {frozenAccounts === 0
              ? "All active accounts verified & normal"
              : `${frozenAccounts} account(s) frozen for audit`}
          </div>
        </div>
      </Card>
    </div>
  );
}
