"use client";

import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Layers,
} from "lucide-react";

interface ICustomerTransactionStatsProps {
  inflow: number;
  outflow: number;
  totalRecords: number;
  filteredCount: number;
}

export default function CustomerTransactionStats({
  inflow,
  outflow,
  totalRecords,
  filteredCount,
}: ICustomerTransactionStatsProps) {
  const netFlow = inflow - outflow;
  const isNetPositive = netFlow >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Inflow / Credits */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Inflow Volume
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Total Credits &amp; Deposits
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            +৳{inflow.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
          Completed deposits &amp; received transfers
        </div>
      </div>

      {/* 2. Total Outflow / Debits */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Outflow Volume
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Total Debits &amp; Payments
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
            -৳{outflow.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
          Completed transfers &amp; withdrawals
        </div>
      </div>

      {/* 3. Net Cash Flow */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
            Net Activity
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            {isNetPositive ? (
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <TrendingDown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            )}
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Net Cash Flow
          </p>
          <p className={`mt-1 text-2xl font-bold tracking-tight ${isNetPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {isNetPositive ? "+" : ""}৳{netFlow.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
          Net movement across accounts
        </div>
      </div>

      {/* 4. Ledger Activity Records */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
            Transactions Count
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <Layers className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Total Ledger Entries
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {totalRecords}{" "}
            <span className="text-xs font-normal text-[var(--text-muted)]">
              {totalRecords === 1 ? "record" : "records"}
            </span>
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>{filteredCount} loaded on page</span>
          <span className="font-medium text-[var(--text-secondary)]">Verified Ledger</span>
        </div>
      </div>
    </div>
  );
}
