"use client";

import React, { useState, useMemo } from "react";
import {
  Landmark,
  Home,
  Briefcase,
  GraduationCap,
  Car,
  CreditCard,
  CalendarClock,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Filter,
  PlusCircle,
  X,
  RotateCcw,
} from "lucide-react";
import type { ILoan, TLoanStatus } from "@/types/loan.type";

interface ICustomerLoanListProps {
  loans: ILoan[];
  isRepaymentWindowOpen: boolean;
  isProcessingRepay?: boolean;
  onViewSchedule: (loan: ILoan) => void;
  onRepayLoan: (loan: ILoan) => void;
  onOpenApplyModal: () => void;
}

const LOAN_STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Active", value: "Active" },
  { label: "Approved", value: "Approved" },
  { label: "Under Review", value: "Under Review" },
  { label: "Pending", value: "Pending" },
  { label: "Completed", value: "Completed" },
  { label: "Rejected", value: "Rejected" },
];

const LOAN_TYPE_OPTIONS: { label: string; value: string }[] = [
  { label: "All Loan Types", value: "ALL" },
  { label: "Personal Loan", value: "Personal Loan" },
  { label: "Business Loan", value: "Business Loan" },
  { label: "Home Loan", value: "Home Loan" },
  { label: "Auto Loan", value: "Auto Loan" },
  { label: "Education Loan", value: "Education Loan" },
];

export default function CustomerLoanList({
  loans,
  isRepaymentWindowOpen,
  isProcessingRepay,
  onViewSchedule,
  onRepayLoan,
  onOpenApplyModal,
}: ICustomerLoanListProps) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const filteredLoans = useMemo(() => {
    return loans.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && l.loanType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchType = (l.loanType || "").toLowerCase().includes(q);
        const matchDesc = (l.description || "").toLowerCase().includes(q);
        const matchId = (l.id || "").toLowerCase().includes(q);
        if (!matchType && !matchDesc && !matchId) return false;
      }
      return true;
    });
  }, [loans, statusFilter, typeFilter, search]);

  const hasActiveFilters =
    statusFilter !== "ALL" || typeFilter !== "ALL" || Boolean(search);

  const getLoanIcon = (loanType: string) => {
    switch (loanType) {
      case "Home Loan":
        return Home;
      case "Business Loan":
        return Briefcase;
      case "Education Loan":
        return GraduationCap;
      case "Auto Loan":
        return Car;
      case "Personal Loan":
      default:
        return Landmark;
    }
  };

  const getStatusBadge = (status: TLoanStatus) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "Approved":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approved
          </span>
        );
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 text-xs font-semibold text-purple-600 dark:text-purple-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Completed
          </span>
        );
      case "Under Review":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 px-2.5 py-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
            <Clock className="h-3.5 w-3.5" />
            Under Review
          </span>
        );
      case "Pending":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            Pending Review
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
            <AlertCircle className="h-3.5 w-3.5" />
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-[var(--border)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
            {status}
          </span>
        );
    }
  };

  if (loans.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-4">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <Landmark className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            No Loan Facilities Found
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            You do not have any active or past loan applications. You can submit an online application for personal, business, or education financing.
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onOpenApplyModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] px-4 py-2 text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Apply for Loan Now</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Filter Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xs flex flex-wrap items-center gap-2.5">
        <div className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--primary)]/20 bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
          <Filter className="h-4 w-4" />
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search loans by type or ID..."
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 pr-8 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Status Filter */}
        <div className="relative w-full sm:w-36 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter loans by status"
            className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-3 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] cursor-pointer"
          >
            {LOAN_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        {/* Type Filter */}
        <div className="relative w-full sm:w-40 shrink-0">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter loans by type"
            className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-3 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] cursor-pointer"
          >
            {LOAN_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        {/* Reset */}
        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={() => {
            setStatusFilter("ALL");
            setTypeFilter("ALL");
            setSearch("");
          }}
          className={`h-9 inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shrink-0 ${
            hasActiveFilters
              ? "border-[var(--primary)]/30 bg-[var(--primary-soft)]/20 text-[var(--primary)] hover:bg-[var(--primary-soft)]/40 cursor-pointer shadow-2xs"
              : "border-[var(--border)] bg-[var(--surface-secondary)]/30 text-[var(--text-muted)] opacity-50 cursor-not-allowed"
          }`}
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 2. Desktop Table Layout (md+) */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-5 py-3.5 text-white">Loan Facility</th>
                <th className="px-5 py-3.5 text-white">Principal &amp; Rate</th>
                <th className="px-5 py-3.5 text-white">Total &amp; Remaining</th>
                <th className="px-5 py-3.5 text-white">Monthly EMI</th>
                <th className="px-5 py-3.5 text-white">Status</th>
                <th className="px-5 py-3.5 text-right text-white">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60">
              {filteredLoans.map((loan) => {
                const IconComponent = getLoanIcon(loan.loanType);
                const canRepay =
                  (loan.status === "Active" || loan.status === "Approved") &&
                  Number(loan.remainingBalance ?? loan.totalPayable ?? 0) > 0;

                const remaining = Number(
                  loan.remainingBalance ?? loan.totalPayable ?? loan.requestedAmount ?? 0,
                );
                const totalPayable = Number(
                  loan.totalPayable ?? loan.requestedAmount ?? 0,
                );

                return (
                  <tr
                    key={loan.id}
                    className="hover:bg-[var(--surface-secondary)]/40 transition-colors"
                  >
                    {/* Facility & Type */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-xs text-[var(--text-primary)]">
                            {loan.loanType}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] font-mono">
                            ID: {loan.id.slice(-8).toUpperCase()} • {loan.durationMonths} Mos
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Principal & Rate */}
                    <td className="px-5 py-4">
                      <p className="font-bold text-[var(--text-primary)] text-sm">
                        ৳{Number(loan.requestedAmount ?? 0).toLocaleString("en-BD")}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {loan.interestRate ?? 12}% p.a.
                      </p>
                    </td>

                    {/* Total & Remaining */}
                    <td className="px-5 py-4">
                      <p className="font-bold text-[var(--text-primary)] text-sm">
                        ৳{remaining.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        of ৳{totalPayable.toLocaleString("en-BD")} total
                      </p>
                    </td>

                    {/* Monthly Installment EMI */}
                    <td className="px-5 py-4">
                      <p className="font-bold text-purple-700 dark:text-purple-400 text-sm">
                        ৳{Number(loan.monthlyInstallment ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Due 1st–10th
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      {getStatusBadge(loan.status)}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {canRepay && (
                          <button
                            type="button"
                            onClick={() => onRepayLoan(loan)}
                            disabled={!isRepaymentWindowOpen || isProcessingRepay}
                            title={
                              isRepaymentWindowOpen
                                ? "Pay upcoming monthly installment"
                                : "Repayment window is closed (1st–10th each month)"
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                              isRepaymentWindowOpen
                                ? "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] cursor-pointer shadow-xs"
                                : "border border-[var(--border)] bg-[var(--surface-secondary)]/50 text-[var(--text-muted)] cursor-not-allowed opacity-60"
                            }`}
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>Pay EMI</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onViewSchedule(loan)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer shadow-2xs"
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          <span>Schedule</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Mobile Card Layout (<md) */}
      <div className="md:hidden space-y-3">
        {filteredLoans.map((loan) => {
          const IconComponent = getLoanIcon(loan.loanType);
          const canRepay =
            (loan.status === "Active" || loan.status === "Approved") &&
            Number(loan.remainingBalance ?? loan.totalPayable ?? 0) > 0;

          const remaining = Number(
            loan.remainingBalance ?? loan.totalPayable ?? loan.requestedAmount ?? 0,
          );
          const totalPayable = Number(
            loan.totalPayable ?? loan.requestedAmount ?? 0,
          );

          return (
            <div
              key={loan.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
                    <IconComponent className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-[var(--text-primary)]">
                      {loan.loanType}
                    </h3>
                    <p className="text-[10px] text-[var(--text-muted)] font-mono">
                      ID: {loan.id.slice(-8).toUpperCase()} • {loan.durationMonths} Mos
                    </p>
                  </div>
                </div>

                <div>{getStatusBadge(loan.status)}</div>
              </div>

              {/* Financial Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]/70 text-xs">
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">Remaining Debt</span>
                  <p className="font-bold text-[var(--text-primary)]">
                    ৳{remaining.toLocaleString("en-BD")}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    of ৳{totalPayable.toLocaleString("en-BD")}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">Monthly EMI</span>
                  <p className="font-bold text-purple-700 dark:text-purple-400">
                    ৳{Number(loan.monthlyInstallment ?? 0).toLocaleString("en-BD")}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">Principal</span>
                  <p className="font-medium text-[var(--text-secondary)]">
                    ৳{Number(loan.requestedAmount ?? 0).toLocaleString("en-BD")}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">Interest Rate</span>
                  <p className="font-medium text-[var(--text-secondary)]">
                    {loan.interestRate ?? 12}% p.a.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]/70">
                <button
                  type="button"
                  onClick={() => onViewSchedule(loan)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-all cursor-pointer"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>Schedule</span>
                </button>

                {canRepay && (
                  <button
                    type="button"
                    onClick={() => onRepayLoan(loan)}
                    disabled={!isRepaymentWindowOpen || isProcessingRepay}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      isRepaymentWindowOpen
                        ? "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] cursor-pointer shadow-xs"
                        : "border border-[var(--border)] bg-[var(--surface-secondary)]/50 text-[var(--text-muted)] cursor-not-allowed opacity-60"
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Pay EMI</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
