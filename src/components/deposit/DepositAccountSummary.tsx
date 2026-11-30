"use client";

import React, { useState } from "react";
import {
  Wallet,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";

interface IDepositAccountSummaryProps {
  selectedAccount?: IAccount;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function DepositAccountSummary({
  selectedAccount,
}: IDepositAccountSummaryProps) {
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
      {/* 1. Target Account Summary Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Target Account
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
            Current balance in {selectedAccount.accountType || "Savings"} account
          </p>
        </div>

        {/* Tier & Daily Limits Information */}
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-3.5 text-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Account Tier</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {selectedAccount.accountType || "Standard Depository"}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Account Daily Outflow Limit</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.dailyLimit ?? 50000))}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Deposit Fee</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              ৳0.00 (Zero Fee Inflow)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Deposit Policy & Security Guidelines */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Deposit Verification Guidelines
          </span>
        </div>

        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="flex items-start gap-2.5">
            <Clock className="h-4 w-4 text-[var(--primary)] shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Deposit requests enter the bank staff verification queue and are processed during official operating hours.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Cash branch deposits and electronic wires are cross-referenced with your reference note for verification.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Once approved by bank staff, your balance is credited immediately and recorded in your transaction history.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
