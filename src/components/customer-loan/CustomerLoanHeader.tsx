"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Landmark,
  PlusCircle,
  History,
  ChevronRight,
} from "lucide-react";

interface ICustomerLoanHeaderProps {
  totalLoans: number;
  activeLoansCount: number;
  onOpenApplyModal: () => void;
}

export default function CustomerLoanHeader({
  totalLoans,
  activeLoansCount,
  onOpenApplyModal,
}: ICustomerLoanHeaderProps) {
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
          <span>Credit &amp; Financing</span>
          <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
          <span className="text-[var(--text-primary)]">Loans</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Loans &amp; Financing
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] px-2.5 py-0.5 text-[11px] font-semibold">
            <Landmark className="h-3 w-3" />
            {activeLoansCount} Active ({totalLoans} Total)
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Apply for personal or business financing, review repayment schedules, and manage monthly installments.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenApplyModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] px-3.5 py-2 text-xs font-semibold shadow-xs transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Apply for Loan</span>
        </button>

        <button
          type="button"
          onClick={() =>
            router.push("/dashboard/customer/transactions?type=Loan+Repayment")
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-medium transition-all cursor-pointer shadow-xs"
        >
          <History className="h-3.5 w-3.5" />
          <span>Repayment History</span>
        </button>
      </div>
    </div>
  );
}
