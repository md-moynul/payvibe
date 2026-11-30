"use client";

import React, { useState } from "react";
import {
  Wallet,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  CreditCard,
  Lock,
} from "lucide-react";
import { Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";

interface ITransferAccountSummaryProps {
  selectedAccount?: IAccount;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function TransferAccountSummary({
  selectedAccount,
}: ITransferAccountSummaryProps) {
  const [copied, setCopied] = useState(false);

  if (!selectedAccount) return null;

  const handleCopyAccount = () => {
    if (!selectedAccount.accountNumber) return;
    navigator.clipboard.writeText(selectedAccount.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Source Account & Limits Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Source Account
            </span>
          </div>
          <Chip
            size="sm"
            variant="soft"
            color={selectedAccount.status === "Active" ? "success" : "danger"}
            className="text-[10px] h-5"
          >
            {selectedAccount.status}
          </Chip>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">
              {selectedAccount.accountNumber}
            </span>
            <button
              type="button"
              onClick={handleCopyAccount}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  <span className="text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatCurrency(Number(selectedAccount.balance ?? 0))}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Available {selectedAccount.accountType || "Savings"} Funds
          </p>
        </div>

        {/* Account Limits Breakdown */}
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-3.5 text-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Daily Transfer Limit</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.dailyLimit ?? 50000))}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Max Single Transaction</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.maxSingleTransaction ?? 25000))}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Min Required Balance</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.minBalance ?? 500))}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Transfer Security & Guarantee Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
          <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Transfer Safeguards
          </span>
        </div>

        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="flex items-start gap-2.5">
            <Clock className="h-4 w-4 text-[var(--primary)] shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Transfers are authenticated with your security PIN and settled in real time with instant sender and recipient ledger updates.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Bank-grade 256-bit SSL encryption safeguards internal transfers across all customer accounts.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <CreditCard className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Digital transaction receipts are generated for every transfer with immutable tracking IDs for your records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
