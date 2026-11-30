"use client";

import React from "react";
import { Wallet, Landmark, ShieldCheck, ArrowRightLeft } from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface ICustomerAccountSummaryCardsProps {
  accounts: IAccount[];
  activeAccount: IAccount;
  totalBalance: number;
}

export default function CustomerAccountSummaryCards({
  accounts,
  activeAccount,
  totalBalance,
}: ICustomerAccountSummaryCardsProps) {
  const activeCount = accounts.filter((a) => a.status === "Active").length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Portfolio Balance */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
            Total Balance
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Wallet className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Combined Accounts Liquidity
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{totalBalance.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>{accounts.length} Total Registered</span>
          <span className="font-semibold text-[var(--text-secondary)]">{activeCount} Active</span>
        </div>
      </div>

      {/* 2. Selected Account Available */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Selected Account
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Landmark className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            {activeAccount.accountType || "Savings"} ({activeAccount.accountNumber})
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{Number(activeAccount.balance ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>Min. Required Buffer:</span>
          <span className="font-semibold text-foreground">
            ৳{Number(activeAccount.minBalance ?? 0).toLocaleString("en-BD")}
          </span>
        </div>
      </div>

      {/* 3. Daily Transfer Allowance */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
            Daily Cap
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <ArrowRightLeft className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Transfer Quota Limit
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{Number(activeAccount.dailyLimit ?? 0).toLocaleString("en-BD")}{" "}
            <span className="text-xs font-normal text-[var(--text-muted)]">/day</span>
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>Single Txn Max:</span>
          <span className="font-semibold text-[var(--text-secondary)]">
            ৳{Number(activeAccount.maxSingleTransaction ?? 0).toLocaleString("en-BD")}
          </span>
        </div>
      </div>

      {/* 4. Security & Compliance Status */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
            Security Status
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Account Protection
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <span>Verified &amp; Safe</span>
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>256-Bit SSL Encrypted</span>
          <span className="font-medium text-emerald-600 dark:text-emerald-400">Active</span>
        </div>
      </div>
    </div>
  );
}
