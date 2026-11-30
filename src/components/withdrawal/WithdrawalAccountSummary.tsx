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
  AlertTriangle,
} from "lucide-react";
import { Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";

interface IWithdrawalAccountSummaryProps {
  selectedAccount?: IAccount;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function WithdrawalAccountSummary({
  selectedAccount,
}: IWithdrawalAccountSummaryProps) {
  const [copied, setCopied] = useState(false);

  if (!selectedAccount) return null;

  const balance = Number(selectedAccount.balance ?? 0);
  const minBalance = Number(selectedAccount.minBalance ?? 0);
  const maxWithdrawable = Math.max(0, balance - minBalance);

  const handleCopyAccount = () => {
    if (!selectedAccount.accountNumber) return;
    navigator.clipboard.writeText(selectedAccount.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Source Account Summary Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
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
            {formatCurrency(balance)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Available balance in {selectedAccount.accountType || "Savings"} account
          </p>
        </div>

        {/* Tier & Safety Limits Breakdown */}
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-3.5 text-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px] font-medium">Max Withdrawable (Enforced)</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">
              {formatCurrency(maxWithdrawable)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px] font-medium">Min Balance Required (Enforced)</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(minBalance)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Daily Transfer Limit (Info)</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.dailyLimit ?? 50000))}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Single Txn Limit (Info)</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(Number(selectedAccount.maxSingleTransaction ?? 25000))}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="text-[11px]">Withdrawal Fee</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              ৳0.00 (Zero Fee)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Withdrawal Policy & Security Guidelines */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
          <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Withdrawal Verification Rules
          </span>
        </div>

        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="flex items-start gap-2.5">
            <Clock className="h-4 w-4 text-[var(--primary)] shrink-0 mt-0.5" />
            <p className="text-[11px]">
              Withdrawal requests enter the staff compliance queue and are verified during official operating hours.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              <strong>Deduction timing:</strong> Funds remain in your account while your request is pending review. Your balance is only debited upon bank approval.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              <strong>Minimum balance safety:</strong> Accounts must maintain at least the required minimum balance ({formatCurrency(minBalance)}) after withdrawal.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <Building2 className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <p className="text-[11px]">
              <strong>Multiple requests:</strong> Live balance is verified at approval time. If earlier approvals reduce your balance, any subsequent request breaching minimum balance will be declined.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
