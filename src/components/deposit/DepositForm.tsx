"use client";

import React, { useState } from "react";
import {
  ArrowDownLeft,
  Wallet,
  Sparkles,
  AlertCircle,
  FileText,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { Button, Spinner, Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";

const QUICK_AMOUNTS = [1000, 2000, 5000, 10000, 25000];

const DEPOSIT_CHANNELS = [
  { id: "Cash Branch Deposit", label: "Cash Branch Deposit", icon: Building2 },
  { id: "Electronic Bank Wire", label: "Electronic Bank Wire", icon: ArrowDownLeft },
  { id: "Direct Deposit / Salary", label: "Direct Deposit / Salary", icon: Wallet },
];

interface IDepositFormProps {
  accounts: IAccount[];
  selectedAccount?: IAccount;
  onAccountChange: (id: string) => void;
  channel: string;
  onChannelChange: (channelId: string) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  errorMessage: string | null;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function DepositForm({
  accounts,
  selectedAccount,
  onAccountChange,
  channel,
  onChannelChange,
  amount,
  onAmountChange,
  description,
  onDescriptionChange,
  errorMessage,
  isSubmitting,
  onSubmit,
  onCancel,
}: IDepositFormProps) {
  const [isReviewStep, setIsReviewStep] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAddQuickAmount = (val: number) => {
    const current = Number(amount) || 0;
    onAmountChange(String(current + val));
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (selectedAccount && selectedAccount.status !== "Active") {
      setValidationError("Selected account is not active. Only Active accounts can accept deposit submissions.");
      return;
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setValidationError("Please enter a valid deposit amount.");
      return;
    }

    if (numericAmount < 100) {
      setValidationError("Minimum deposit amount is ৳100.00.");
      return;
    }

    setIsReviewStep(true);
  };

  const handleFinalSubmit = (e?: React.FormEvent | unknown) => {
    if (isSubmitting) return;
    if (e && typeof (e as { preventDefault?: () => void }).preventDefault === "function") {
      (e as { preventDefault: () => void }).preventDefault();
    }
    setIsReviewStep(false);
    onSubmit(e as React.FormEvent);
  };

  const activeError = errorMessage || validationError;
  const numericAmount = Number(amount) || 0;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs transition-all lg:col-span-2">
      {/* Form Title & Channel Badge */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ArrowDownLeft className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {isReviewStep ? "Review Deposit Request" : "Deposit Funds Form"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isReviewStep
                ? "Verify the deposit details before submitting to the approval queue."
                : "Submit a verified deposit request to credit funds into your account."}
            </p>
          </div>
        </div>
        <Chip
          size="sm"
          variant="soft"
          className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 h-5"
        >
          {isReviewStep ? "Step 2 of 2" : "Zero Fee Inflow"}
        </Chip>
      </div>

      {/* Error Alert Banner */}
      {activeError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--error)]/30 bg-[var(--error)]/10 p-3.5 text-xs text-[var(--error)] animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Deposit Alert</span>
            <p className="text-[11px] leading-relaxed opacity-90">{activeError}</p>
          </div>
        </div>
      )}

      {/* Review Confirmation Step */}
      {isReviewStep ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Destination Account
              </span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {selectedAccount?.accountNumber} ({selectedAccount?.accountType || "Savings"})
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Deposit Method / Channel
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {channel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Processing Fee
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                ৳0.00 (Zero Fee)
              </span>
            </div>

            {description.trim() && (
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  Reference Note
                </span>
                <span className="italic text-[var(--text-primary)] truncate max-w-xs">
                  &ldquo;{description.trim()}&rdquo;
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Deposit Credit Amount
              </span>
              <span className="text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(numericAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Upon submission, your deposit request will be queued for bank staff verification and credited once approved.</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              isDisabled={isSubmitting}
              onPress={() => setIsReviewStep(false)}
              className="font-medium text-xs rounded-xl px-4 h-10 border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
            >
              Back to Edit
            </Button>

            <Button
              type="button"
              variant="primary"
              isDisabled={isSubmitting}
              onPress={() => handleFinalSubmit()}
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <ArrowDownLeft className="h-4 w-4" />
                  <span>Confirm &amp; Deposit {formatCurrency(numericAmount)}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        /* Edit Form Step */
        <form onSubmit={handleProceedToReview} className="space-y-5">
          {/* 1. Destination Account Selector */}
          {accounts.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Select Destination Account
              </label>
              <select
                value={selectedAccount?.id ?? ""}
                onChange={(e) => onAccountChange(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--brand-primary-light)]/30"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountNumber} ({acc.accountType} — {formatCurrency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Deposit Method / Channel Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-primary)]">
              Deposit Method / Inflow Channel
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DEPOSIT_CHANNELS.map((ch) => {
                const Icon = ch.icon;
                const isSelected = channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChannelChange(ch.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--primary-soft)]/20 shadow-xs ring-1 ring-[var(--primary)]/40 text-[var(--text-primary)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? "bg-[var(--primary)] text-white"
                          : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold truncate">{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Deposit Amount & Quick Amount Buttons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Deposit Amount
              </label>
              <span className="text-xs text-[var(--text-muted)]">
                Current Balance:{" "}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {formatCurrency(Number(selectedAccount?.balance ?? 0))}
                </strong>
              </span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none font-bold text-sm text-[var(--text-muted)]">
                ৳
              </div>
              <input
                type="number"
                min={100}
                step="any"
                required
                disabled={isSubmitting}
                value={amount}
                onChange={(e) => {
                  onAmountChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. 5,000"
                className="w-full h-10 pl-8 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
              />
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mr-1">
                <Sparkles className="h-3 w-3 text-[var(--primary)]" />
                Quick:
              </span>
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuickAmount(val)}
                  className="h-7 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer"
                >
                  +৳{val.toLocaleString("en-BD")}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Description or Reference */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-primary)]">
              Description or Reference (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                <FileText className="h-4 w-4" />
              </div>
              <input
                type="text"
                disabled={isSubmitting}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="e.g. Cash branch deposit slip #10492 / Salary payout"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
              />
            </div>
          </div>

          {/* Inactive Account Notice */}
          {selectedAccount && selectedAccount.status !== "Active" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Account Access Restricted:</span>
                <p className="text-[11px] leading-relaxed mt-0.5">
                  The selected account is currently <strong>{selectedAccount.status}</strong>. Depository submissions can only be accepted into Active accounts.
                </p>
              </div>
            </div>
          )}

          {/* Form Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onPress={onCancel}
              className="font-medium text-xs rounded-xl px-4 h-10 border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              isDisabled={isSubmitting || selectedAccount?.status !== "Active"}
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
            >
              <span>Review Deposit Request</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
