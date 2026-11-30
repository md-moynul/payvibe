"use client";

import React from "react";
import {
  Landmark,
  Wallet,
  CalendarClock,
  FileText,
} from "lucide-react";
import type { ILoan } from "@/types/loan.type";

interface ICustomerLoanStatsProps {
  loans: ILoan[];
}

export default function CustomerLoanStats({ loans }: ICustomerLoanStatsProps) {
  const activeLoans = loans.filter(
    (l) => l.status === "Active" || l.status === "Approved",
  );
  const completedLoans = loans.filter((l) => l.status === "Completed");

  const totalOutstanding = activeLoans.reduce(
    (sum, l) => sum + Number(l.remainingBalance ?? l.totalPayable ?? l.requestedAmount ?? 0),
    0,
  );

  const totalMonthlyInstallment = activeLoans.reduce(
    (sum, l) => sum + Number(l.monthlyInstallment ?? 0),
    0,
  );

  const totalBorrowedPrincipal = loans
    .filter((l) => l.status !== "Rejected" && l.status !== "Pending")
    .reduce((sum, l) => sum + Number(l.requestedAmount ?? 0), 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Outstanding Debt */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Outstanding
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Wallet className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Remaining Loan Balance
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{totalOutstanding.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>{activeLoans.length} Active {activeLoans.length === 1 ? "Loan" : "Loans"}</span>
          <span className="font-semibold text-[var(--text-secondary)]">BDT Base</span>
        </div>
      </div>

      {/* 2. Monthly Installments (EMI) */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
            Monthly EMI
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <CalendarClock className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Active Monthly Due
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{totalMonthlyInstallment.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>Due 1st–10th Monthly</span>
          <span className="font-semibold text-purple-600 dark:text-purple-400">Auto Deduct</span>
        </div>
      </div>

      {/* 3. Total Financed Principal */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
            Total Borrowed
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Landmark className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Approved Financing Volume
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{totalBorrowedPrincipal.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>{completedLoans.length} Fully Settled</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Good Standing</span>
        </div>
      </div>

      {/* 4. Portfolio Applications Status */}
      <div className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            Facility Portfolio
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FileText className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Total Applications
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {loans.length}{" "}
            <span className="text-xs font-normal text-[var(--text-muted)]">
              {loans.length === 1 ? "application" : "applications"}
            </span>
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <span>{activeLoans.length} Active / {completedLoans.length} Paid</span>
          <span className="font-medium text-emerald-600 dark:text-emerald-400">Verified</span>
        </div>
      </div>
    </div>
  );
}
