"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Copy,
  Check,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Building2,
  Layers,
} from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface ICustomerAccountCardProps {
  account: IAccount;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export default function CustomerAccountCard({
  account,
  isSelected,
  onSelect,
}: ICustomerAccountCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyNumber = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!account.accountNumber) return;
    navigator.clipboard.writeText(account.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isSavings = account.accountType === "Savings Account";
  const isBusiness = account.accountType === "Business Account";

  // Status visual configurations
  const getStatusBadge = () => {
    switch (account.status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "Frozen":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Frozen
          </span>
        );
      case "Inactive":
      case "Blocked":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {account.status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {account.status}
          </span>
        );
    }
  };

  return (
    <div
      onClick={() => onSelect(account.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onSelect(account.id);
        }
      }}
      className={`relative group overflow-hidden rounded-2xl border p-5 transition-all duration-300 cursor-pointer text-left ${
        isSelected
          ? "border-[var(--primary)] bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[var(--primary-soft)]/20 shadow-md ring-2 ring-[var(--primary)]/40"
          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/40 hover:bg-[var(--surface-secondary)]/50 hover:shadow-sm"
      }`}
    >
      {/* Background Decorative Glow */}
      <div
        className={`absolute -right-12 -top-12 h-32 w-32 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isSelected
            ? "bg-[var(--primary)]/15 opacity-100"
            : "bg-[var(--primary)]/5 opacity-0 group-hover:opacity-100"
        }`}
      />

      {/* Top Header: Account Type Badge, Chip Icon, Status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              isSelected
                ? "bg-[var(--primary)] text-white shadow-xs"
                : "border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            {isSavings ? (
              <Landmark className="h-4 w-4" />
            ) : isBusiness ? (
              <Building2 className="h-4 w-4" />
            ) : (
              <Layers className="h-4 w-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              {account.accountType || "Savings Account"}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              {account.currency || "BDT"} • Depository
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {isSelected && (
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Active</span>
            </div>
          )}
        </div>
      </div>

      {/* Account Number with Copy Button */}
      <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)]/70 bg-[var(--surface-secondary)]/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span className="font-mono text-xs font-bold tracking-wider text-[var(--text-primary)]">
            {account.accountNumber}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyNumber}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
          title="Copy Account Number"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[var(--text-muted)]" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Balance Display */}
      <div className="mt-4 space-y-1">
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Available Balance</span>
          <span>Currency: {account.currency || "BDT"}</span>
        </div>
        <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          ৳{Number(account.balance ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

      {/* Limits & Footer Navigation */}
      <div className="mt-4 pt-3 border-t border-[var(--border)]/80 flex items-center justify-between text-[11px]">
        <div className="text-[var(--text-muted)] truncate max-w-[65%]">
          Min Buffer: <span className="font-medium text-[var(--text-secondary)]">৳{Number(account.minBalance ?? 0).toLocaleString("en-BD")}</span>
        </div>

        <Link
          href={`/dashboard/customer/accounts/${encodeURIComponent(account.id)}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
        >
          <span>Specifications</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
