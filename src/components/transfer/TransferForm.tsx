"use client";

import React, { useState } from "react";
import {
  Send,
  CreditCard,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  FileText,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import { Button, Spinner, Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

interface ITransferFormProps {
  accounts: IAccount[];
  selectedAccount?: IAccount;
  onAccountChange: (id: string) => void;
  recipientAccountNumber: string;
  onRecipientChange: (value: string) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  pin: string;
  onPinChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  errorMessage: string | null;
  isTransferring: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function TransferForm({
  accounts,
  selectedAccount,
  onAccountChange,
  recipientAccountNumber,
  onRecipientChange,
  amount,
  onAmountChange,
  pin,
  onPinChange,
  description,
  onDescriptionChange,
  errorMessage,
  isTransferring,
  onSubmit,
  onCancel,
}: ITransferFormProps) {
  const [showPin, setShowPin] = useState(false);
  const [isReviewStep, setIsReviewStep] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAddQuickAmount = (val: number) => {
    const current = Number(amount) || 0;
    onAmountChange(String(current + val));
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const numericAmount = Number(amount);
    if (!recipientAccountNumber.trim()) {
      setValidationError("Please enter a valid recipient account number.");
      return;
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setValidationError("Please enter a valid transfer amount.");
      return;
    }

    if (selectedAccount && numericAmount > selectedAccount.balance) {
      setValidationError(
        `Insufficient balance. Available in account: ${formatCurrency(selectedAccount.balance)}`
      );
      return;
    }

    if (!/^\d{4,6}$/.test(pin.trim())) {
      setValidationError("Please enter your 4–6 digit security transaction PIN.");
      return;
    }

    setIsReviewStep(true);
  };

  const handleFinalSubmit = (e?: React.FormEvent | unknown) => {
    if (e && typeof (e as { preventDefault?: () => void }).preventDefault === "function") {
      (e as { preventDefault: () => void }).preventDefault();
    }
    onSubmit(e as React.FormEvent);
  };

  const activeError = errorMessage || validationError;
  const numericAmount = Number(amount) || 0;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs transition-all lg:col-span-2">
      {/* Form Title & Badge */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {isReviewStep ? "Review Transfer Details" : "Send Money"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isReviewStep
                ? "Verify the transaction details before confirming funds transfer."
                : "Instant, zero-fee transfers within the PayVibe banking network."}
            </p>
          </div>
        </div>
        <Chip
          size="sm"
          variant="soft"
          className="text-[10px] font-semibold bg-[var(--primary-soft)] text-[var(--primary)] h-5"
        >
          {isReviewStep ? "Step 2 of 2" : "Zero Fee"}
        </Chip>
      </div>

      {/* Error Alert */}
      {activeError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--error)]/30 bg-[var(--error)]/10 p-3.5 text-xs text-[var(--error)] animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Transaction Alert</span>
            <p className="text-[11px] leading-relaxed opacity-90">{activeError}</p>
          </div>
        </div>
      )}

      {/* Review Step Card */}
      {isReviewStep ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Source Account
              </span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {selectedAccount?.accountNumber} ({selectedAccount?.accountType || "Savings"})
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Recipient Account
              </span>
              <span className="font-mono font-bold text-[var(--primary)] uppercase">
                {recipientAccountNumber.trim().toUpperCase()}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Transfer Fee
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                ৳0.00 (Free)
              </span>
            </div>

            {description.trim() && (
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  Note / Reference
                </span>
                <span className="italic text-[var(--text-primary)] truncate max-w-xs">
                  &ldquo;{description.trim()}&rdquo;
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Total Transfer Amount
              </span>
              <span className="text-xl font-bold tracking-tight text-[var(--primary)]">
                {formatCurrency(numericAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>PIN verified. Funds will be deposited into the recipient account immediately.</span>
          </div>

          {/* Review Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              isDisabled={isTransferring}
              onPress={() => setIsReviewStep(false)}
              className="font-medium text-xs rounded-xl px-4 h-10 border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
            >
              Back to Edit
            </Button>

            <Button
              type="button"
              variant="primary"
              isDisabled={isTransferring}
              onPress={() => handleFinalSubmit()}
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
            >
              {isTransferring ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>Settling Transfer...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Confirm &amp; Send {formatCurrency(numericAmount)}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        /* Edit Step Form */
        <form onSubmit={handleProceedToReview} className="space-y-5">
          {/* 1. Source Account Selector (if customer has 2+ accounts) */}
          {accounts.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Source Account
              </label>
              <select
                value={selectedAccount?.id ?? ""}
                onChange={(e) => onAccountChange(e.target.value)}
                disabled={isTransferring}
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

          {/* 2. Recipient Account Number */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Recipient Account Number
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                PayVibe network accounts
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                <CreditCard className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                disabled={isTransferring}
                value={recipientAccountNumber}
                onChange={(e) => {
                  onRecipientChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. PV-58610105"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
              />
            </div>
          </div>

          {/* 3. Transfer Amount & Quick Amount Buttons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Transfer Amount
              </label>
              <span className="text-xs text-[var(--text-muted)]">
                Available:{" "}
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
                min={1}
                step="any"
                required
                disabled={isTransferring}
                value={amount}
                onChange={(e) => {
                  onAmountChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="0.00"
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

          {/* 4. Security Transaction PIN */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Security Transaction PIN
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">4–6 digits</span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                maxLength={6}
                required
                disabled={isTransferring}
                value={pin}
                onChange={(e) => {
                  onPinChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="••••"
                className="w-full h-10 pl-10 pr-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] font-mono text-sm tracking-widest text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                tabIndex={-1}
                aria-label={showPin ? "Hide PIN" : "Show PIN"}
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 5. Optional Reference / Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-primary)]">
              Note or Reference (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                <FileText className="h-4 w-4" />
              </div>
              <input
                type="text"
                disabled={isTransferring}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="e.g. Family support, dinner split, rent"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
              />
            </div>
          </div>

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
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
            >
              <span>Review Transfer</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
