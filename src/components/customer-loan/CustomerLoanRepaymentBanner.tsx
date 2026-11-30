"use client";

import React from "react";
import { CalendarClock, AlertTriangle, ShieldCheck } from "lucide-react";

interface ICustomerLoanRepaymentBannerProps {
  isOpen: boolean;
  message: string;
}

export default function CustomerLoanRepaymentBanner({
  isOpen,
  message,
}: ICustomerLoanRepaymentBannerProps) {
  return (
    <div
      className={`rounded-2xl border p-4 transition-all duration-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
        isOpen
          ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-950 dark:text-emerald-100"
          : "border-amber-500/30 bg-amber-500/5 text-amber-950 dark:text-amber-100"
      }`}
    >
      <div className="flex items-start sm:items-center gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            isOpen
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
          }`}
        >
          {isOpen ? (
            <CalendarClock className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              {isOpen
                ? "Monthly Installment Repayment Window: OPEN"
                : "Monthly Installment Window: SCHEDULED"}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isOpen
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
              }`}
            >
              {isOpen ? "1st – 10th of Month" : "Opens on 1st"}
            </span>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-3xl">
            {message}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] self-end sm:self-auto shrink-0">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Direct Account Settlement</span>
      </div>
    </div>
  );
}
