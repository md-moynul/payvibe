"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CreditCard,
  Copy,
  Check,
  Building2,
  Calendar,
  Lock,
  ExternalLink,
} from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface ICustomerAccountLimitsBreakdownProps {
  account: IAccount;
}

export default function CustomerAccountLimitsBreakdown({
  account,
}: ICustomerAccountLimitsBreakdownProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (account.accountNumber) {
      navigator.clipboard.writeText(account.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getStatusBadge = () => {
    switch (account.status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "Frozen":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Frozen
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {account.status}
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Account Specifications &amp; Limits
              </h2>
              {getStatusBadge()}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Official banking parameters, regulatory limits, and reserve requirements for {account.accountNumber}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/60 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>Copy Account #</span>
              </>
            )}
          </button>

          <Link
            href={`/dashboard/customer/accounts/${encodeURIComponent(account.id)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary-soft)]/20 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)]/40 transition-all"
          >
            <span>Full Specs</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Specifications Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Account Number */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-3.5 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Account Number
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-[var(--text-primary)] select-all">
              {account.accountNumber}
            </span>
            <span className="inline-flex items-center rounded-md bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--primary)]">
              PRIMARY
            </span>
          </div>
        </div>

        {/* 2. Account Type */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-3.5 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Account Type
          </span>
          <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{account.accountType || "Savings Account"}</span>
          </div>
        </div>

        {/* 3. Base Currency */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-3.5 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Base Currency
          </span>
          <p className="text-sm font-bold text-[var(--text-primary)]">
            {account.currency || "BDT"} (৳) • Bangladeshi Taka
          </p>
        </div>

        {/* 4. Date Opened */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-3.5 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Registration Date
          </span>
          <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
            <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>
              {account.createdAt
                ? new Date(account.createdAt).toLocaleDateString("en-BD", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Active Ledger"}
            </span>
          </div>
        </div>
      </div>

      {/* Financial Limits and Rules Section */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Financial Limits &amp; Enforced Controls
        </h3>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {/* Enforced Minimum Required Balance */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                Minimum Reserve Buffer
              </span>
              <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                Enforced
              </span>
            </div>
            <div className="text-xl font-bold text-[var(--text-primary)]">
              ৳{Number(account.minBalance ?? 0).toLocaleString("en-BD")}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Mandatory account buffer. The core banking engine rejects transfers or withdrawals if balance falls below this minimum.
            </p>
          </div>

          {/* Informational Daily Transfer Cap */}
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                Daily Transfer Quota
              </span>
              <span className="rounded-md bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                Transfer Cap
              </span>
            </div>
            <div className="text-xl font-bold text-[var(--text-primary)]">
              ৳{Number(account.dailyLimit ?? 0).toLocaleString("en-BD")}{" "}
              <span className="text-xs font-normal text-[var(--text-muted)]">/day</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Daily cumulative limit for outgoing fund transfers. Resets every 24 hours at midnight.
            </p>
          </div>

          {/* Informational Max Single Transaction */}
          <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
                Single Transaction Cap
              </span>
              <span className="rounded-md bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                Per-Txn Max
              </span>
            </div>
            <div className="text-xl font-bold text-[var(--text-primary)]">
              ৳{Number(account.maxSingleTransaction ?? 0).toLocaleString("en-BD")}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Maximum allowable amount for an individual fund transfer. Larger amounts require administrative review.
            </p>
          </div>
        </div>
      </div>

      {/* Security & Verification Guarantee Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-4 py-3 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-medium text-[var(--text-primary)]">
            Protected by Bank-Grade 256-Bit SSL Encryption &amp; Real-Time Fraud Defense
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
          <Lock className="h-3.5 w-3.5" />
          <span>PayVibe FDIC-Insured Partner Banking</span>
        </div>
      </div>
    </div>
  );
}
