"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  ChevronRight,
  Wallet,
} from "lucide-react";

interface ICustomerAccountHeaderProps {
  totalAccounts: number;
  hasActiveAccount: boolean;
}

export default function CustomerAccountHeader({
  totalAccounts,
  hasActiveAccount,
}: ICustomerAccountHeaderProps) {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[var(--border)]">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          <Link
            href="/dashboard/customer"
            className="hover:text-[var(--primary)] transition-colors"
          >
            Dashboard
          </Link>
          <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
          <span>Banking</span>
          <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
          <span className="text-[var(--text-primary)]">My Accounts</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            My Bank Accounts
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] px-2.5 py-0.5 text-[11px] font-semibold">
            <Wallet className="h-3 w-3" />
            {totalAccounts} {totalAccounts === 1 ? "Account" : "Accounts"}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Manage your checking and savings accounts, monitor balances, check limits, and view transaction history.
        </p>
      </div>

      {hasActiveAccount && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/dashboard/customer/transfers")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] px-3 py-2 text-xs font-semibold shadow-xs transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Transfer</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push("/dashboard/customer/deposits-withdrawals/deposits")
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Deposit</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push("/dashboard/customer/deposits-withdrawals/withdrawals")
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Withdraw</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/dashboard/customer/transactions")}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-medium transition-all cursor-pointer shadow-xs"
          >
            <History className="h-3.5 w-3.5" />
            <span>Ledger</span>
          </button>
        </div>
      )}
    </div>
  );
}
