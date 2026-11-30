"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowDownLeft, ShieldCheck, ChevronRight } from "lucide-react";

interface IDepositHeaderProps {
  onBack: () => void;
}

export default function DepositHeader({ onBack }: IDepositHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-[var(--border)]">
      <div className="flex items-start sm:items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40 mt-0.5 sm:mt-0"
          aria-label="Back to deposits and withdrawals"
          title="Back to deposits and withdrawals"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Link
              href="/dashboard/customer"
              className="hover:text-[var(--primary)] transition-colors"
            >
              Dashboard
            </Link>
            <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
            <Link
              href="/dashboard/customer/deposits-withdrawals"
              className="hover:text-[var(--primary)] transition-colors"
            >
              Deposits &amp; Withdrawals
            </Link>
            <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
            <span className="text-[var(--text-primary)]">Deposit Funds</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <span>Deposit Funds</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold">
              <ArrowDownLeft className="h-3 w-3" />
              Verified Inflow
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Submit a deposit request to add funds into your PayVibe depository account.
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] text-xs text-[var(--text-muted)]">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span className="font-medium text-[var(--text-secondary)]">Audited Inflow Protocol</span>
      </div>
    </div>
  );
}
