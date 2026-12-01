"use client";

import React from "react";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  TrendingUp,
  CreditCard,
} from "lucide-react";

interface ICustomerDashboardStatsProps {
  balance: number;
  allAccountsTotalBalance: number;
  hasMultipleAccounts: boolean;
  totalDeposits: number;
  totalWithdrawals: number;
  activeLoansCount: number;
  remainingLoanBalance: number;
}

const formatCurrency = (amount: number) => {
  return `৳${Number(amount ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function CustomerDashboardStats({
  balance,
  allAccountsTotalBalance,
  hasMultipleAccounts,
  totalDeposits,
  totalWithdrawals,
  activeLoansCount,
  remainingLoanBalance,
}: ICustomerDashboardStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Primary Available Balance Card */}
      <div className="group relative overflow-hidden rounded-2xl border border-(--primary)/30 bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-(--primary)/60 hover:shadow-md">
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-(--primary)/10 blur-2xl pointer-events-none group-hover:bg-(--primary)/15 transition-all" />
        
        <div className="relative space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--primary)/20 bg-(--primary-soft) px-2.5 py-0.5 text-[11px] font-semibold text-(--primary)">
              <span className="h-1.5 w-1.5 rounded-full bg-(--primary) animate-pulse" />
              Available Balance
            </span>
            <div className="rounded-xl border border-(--primary)/20 bg-(--primary-soft) p-2 text-(--primary)">
              <Wallet className="h-4 w-4" />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-(--text-muted)">
              Active Account Balance
            </p>
            <div className="mt-1 text-2xl font-bold tracking-tight text-(--text-primary)">
              {formatCurrency(balance)}
            </div>
          </div>

          <div className="pt-2.5 border-t border-(--border) flex items-center justify-between text-[11px] text-(--text-muted)">
            <span>
              {hasMultipleAccounts
                ? `All Accounts: ${formatCurrency(allAccountsTotalBalance)}`
                : "Active depository funds"}
            </span>
            <CreditCard className="h-3.5 w-3.5 text-(--text-muted)/60" />
          </div>
        </div>
      </div>

      {/* 2. Total Inflow / Deposits Card */}
      <div className="group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md">
        <div className="relative space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" />
              Total Inflow
            </span>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-(--text-muted)">
              Completed Deposits
            </p>
            <div className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalDeposits)}
            </div>
          </div>

          <div className="pt-2.5 border-t border-(--border) text-[11px] text-(--text-muted)">
            Lifetime incoming deposits
          </div>
        </div>
      </div>

      {/* 3. Total Outflow / Withdrawals Card */}
      <div className="group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 hover:shadow-md">
        <div className="relative space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Total Outflow
            </span>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-(--text-muted)">
              Completed Withdrawals
            </p>
            <div className="mt-1 text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {formatCurrency(totalWithdrawals)}
            </div>
          </div>

          <div className="pt-2.5 border-t border-(--border) text-[11px] text-(--text-muted)">
            Lifetime cash payouts
          </div>
        </div>
      </div>

      {/* 4. Active Credit & Loans Card */}
      <div className="group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/40 hover:shadow-md">
        <div className="relative space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
              Credit Facility
            </span>
            <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-2 text-sky-600 dark:text-sky-400">
              <Landmark className="h-4 w-4" />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-(--text-muted)">
              Active Loans
            </p>
            <div className="mt-1 text-2xl font-bold tracking-tight text-(--text-primary)">
              {activeLoansCount}{" "}
              <span className="text-xs font-normal text-(--text-muted)">
                {activeLoansCount === 1 ? "active loan" : "active loans"}
              </span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-(--border) text-[11px] text-(--text-muted) truncate">
            Due Balance: {formatCurrency(remainingLoanBalance)}
          </div>
        </div>
      </div>
    </div>
  );
}
