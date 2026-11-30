"use client";

import React from "react";
import {
  Search,
  Filter,
  X,
  RotateCcw,
  ChevronDown,
  ArrowUpDown,
  Calendar,
  Wallet,
} from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface ICustomerTransactionFiltersProps {
  search: string;
  type: string;
  status: string;
  selectedAccount: string;
  fromDate: string;
  toDate: string;
  sortBy: string;
  accounts: IAccount[];
  onSearchChange: (val: string) => void;
  onTypeChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onAccountChange: (val: string) => void;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  onSortByChange: (val: string) => void;
  onReset: () => void;
}

const TRANSACTION_TYPES = [
  { label: "All Types", value: "ALL" },
  { label: "Transfer", value: "Transfer" },
  { label: "Deposit", value: "Deposit" },
  { label: "Withdrawal", value: "Withdrawal" },
  { label: "Loan Repayment", value: "Loan Repayment" },
  { label: "Loan Disbursement", value: "Loan Disbursement" },
];

const TRANSACTION_STATUSES = [
  { label: "All Statuses", value: "ALL" },
  { label: "Completed", value: "Completed" },
  { label: "Pending", value: "Pending" },
  { label: "Failed", value: "Failed" },
];

const SORT_OPTIONS = [
  { label: "Date: Newest First", value: "date-desc" },
  { label: "Date: Oldest First", value: "date-asc" },
  { label: "Amount: Highest First", value: "amount-desc" },
  { label: "Amount: Lowest First", value: "amount-asc" },
];

export default function CustomerTransactionFilters({
  search,
  type,
  status,
  selectedAccount,
  fromDate,
  toDate,
  sortBy,
  accounts,
  onSearchChange,
  onTypeChange,
  onStatusChange,
  onAccountChange,
  onFromDateChange,
  onToDateChange,
  onSortByChange,
  onReset,
}: ICustomerTransactionFiltersProps) {
  const hasActiveFilters =
    Boolean(search) ||
    type !== "ALL" ||
    status !== "ALL" ||
    selectedAccount !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    sortBy !== "date-desc";

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4 shadow-xs space-y-3">
      {/* Primary Row: Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Filter Indicator Badge */}
        <div className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--primary)]/20 bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
          <Filter className="h-4 w-4" />
          {hasActiveFilters && (
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[var(--primary)] ring-2 ring-[var(--surface)] animate-pulse" />
          )}
        </div>

        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Txn ID, note, counterparty..."
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-9 pr-8 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Transaction Type Filter */}
        <div className="relative w-full sm:w-36 shrink-0">
          <select
            value={type}
            onChange={(e) => onTypeChange(e.target.value)}
            aria-label="Filter by transaction type"
            className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-3 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
          >
            {TRANSACTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        {/* Status Filter */}
        <div className="relative w-full sm:w-32 shrink-0">
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Filter by transaction status"
            className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-3 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
          >
            {TRANSACTION_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        {/* Account Filter */}
        {accounts.length > 0 && (
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={selectedAccount}
              onChange={(e) => onAccountChange(e.target.value)}
              aria-label="Filter by bank account"
              className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-7 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
            >
              <option value="ALL">All Accounts</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.accountNumber}>
                  {acc.accountNumber} ({acc.accountType || "Savings"})
                </option>
              ))}
            </select>
            <Wallet className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          </div>
        )}

        {/* Sort Selector */}
        <div className="relative w-full sm:w-44 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            aria-label="Sort transactions"
            className="h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 pl-7 pr-8 text-xs font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        {/* Reset Filters Button */}
        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilters}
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

      {/* Secondary Row: Date Range */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]/70 text-xs">
        <div className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
          <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Date Filter:</span>
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[11px] text-[var(--text-secondary)]">From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="h-8 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-2.5 text-xs text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[11px] text-[var(--text-secondary)]">To:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="h-8 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-2.5 text-xs text-[var(--text-primary)] outline-none transition hover:border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
          />
        </div>

        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              onFromDateChange("");
              onToDateChange("");
            }}
            className="text-[11px] text-[var(--primary)] hover:underline ml-1 cursor-pointer font-medium"
          >
            Clear Dates
          </button>
        )}
      </div>
    </div>
  );
}
