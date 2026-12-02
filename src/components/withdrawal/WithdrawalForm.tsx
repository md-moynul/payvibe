"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Wallet,
  Sparkles,
  AlertCircle,
  FileText,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Building2,
  CreditCard,
  Banknote,
  AlertTriangle,
} from "lucide-react";
import { Button, Spinner, Chip } from "@heroui/react";
import type { IAccount } from "@/types/account.type";
import { useGetPublicFeeSettingsQuery } from "@/redux/features/transaction/transaction.api";
import { calculateFeeAmount } from "@/lib/fee-validation";

const QUICK_AMOUNTS = [1000, 2000, 5000, 10000];

const WITHDRAWAL_CHANNELS = [
  { id: "Bank Branch Cash Counter", label: "Branch Cash Counter", icon: Banknote },
  { id: "Electronic Bank Transfer", label: "Electronic Wire Transfer", icon: Building2 },
  { id: "ATM Cardless Withdrawal", label: "ATM Cardless Code", icon: CreditCard },
];

interface IWithdrawalFormProps {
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
  onSubmit: () => void;
  onCancel: () => void;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function calculateMaxWithdrawable(
  balance: number,
  minBalance: number,
  feeRate: number,
): number {
  const available = Math.max(0, balance - minBalance);
  if (feeRate === 0) return available;

  let lowCents = 0;
  let highCents = Math.floor(available * 100 + 1e-8);
  while (lowCents < highCents) {
    const candidateCents = Math.ceil((lowCents + highCents) / 2);
    const principal = candidateCents / 100;
    const total = Number(
      (principal + calculateFeeAmount(principal, feeRate)).toFixed(2),
    );
    if (total <= available + 1e-8) {
      lowCents = candidateCents;
    } else {
      highCents = candidateCents - 1;
    }
  }

  return lowCents / 100;
}

export default function WithdrawalForm({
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
}: IWithdrawalFormProps) {
  const [isReviewStep, setIsReviewStep] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const {
    data: feeRes,
    isLoading: isFeeLoading,
    isFetching: isFeeFetching,
    isError: isFeeError,
    refetch: refetchFeeSettings,
  } = useGetPublicFeeSettingsQuery();
  const feeSettings = isFeeError ? undefined : feeRes?.data;
  const withdrawalFeeRate = feeSettings?.withdrawalFeeRate;

  const balance = Number(selectedAccount?.balance ?? 0);
  const minBalance = Number(selectedAccount?.minBalance ?? 0);
  const maxWithdrawable = feeSettings
    ? calculateMaxWithdrawable(
        balance,
        minBalance,
        feeSettings.withdrawalFeeRate,
      )
    : undefined;
  const numericAmount = Number(amount) || 0;
  const estimatedFee = feeSettings
    ? calculateFeeAmount(numericAmount, feeSettings.withdrawalFeeRate)
    : undefined;
  const totalDeduction =
    estimatedFee === undefined
      ? undefined
      : Number((numericAmount + estimatedFee).toFixed(2));

  const isOverBalance =
    totalDeduction !== undefined && totalDeduction > balance;
  const isBreachingMin =
    totalDeduction !== undefined && balance - totalDeduction < minBalance;
  const remainingEstimated =
    totalDeduction === undefined
      ? undefined
      : Math.max(0, balance - totalDeduction);

  const handleAddQuickAmount = (val: number) => {
    const current = Number(amount) || 0;
    const next = current + val;
    onAmountChange(String(next));
  };

  const handleSetQuickPercentage = (ratio: number) => {
    if (maxWithdrawable === undefined) return;
    const val = Math.floor(maxWithdrawable * ratio);
    onAmountChange(String(val > 0 ? val : ""));
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (
      !feeSettings ||
      isFeeError ||
      estimatedFee === undefined ||
      totalDeduction === undefined
    ) {
      return;
    }

    if (selectedAccount && selectedAccount.status !== "Active") {
      setValidationError("Selected account is not active. Withdrawals can only be processed from Active accounts.");
      return;
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setValidationError("Please enter a valid withdrawal amount.");
      return;
    }

    if (totalDeduction > balance) {
      setValidationError(
        `Withdrawal amount plus ${withdrawalFeeRate}% fee (${formatCurrency(estimatedFee)}) exceeds your available balance (${formatCurrency(balance)}).`,
      );
      return;
    }

    if (isBreachingMin) {
      setValidationError(
        `This withdrawal including ${withdrawalFeeRate}% fee would breach your minimum balance requirement (${formatCurrency(minBalance)}).`,
      );
      return;
    }

    setIsReviewStep(true);
  };

  const handleFinalSubmit = () => {
    if (isSubmitting || !feeSettings || isFeeError) return;
    setIsReviewStep(false);
    onSubmit();
  };

  const activeError = errorMessage || validationError;

  return (
    <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-xs transition-all lg:col-span-2">
      {/* Form Title & Step Badge */}
      <div className="flex items-center justify-between border-b border-(--border) pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ArrowUpRight className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-(--text-primary)">
              {isReviewStep ? "Review Withdrawal Request" : "Withdraw Funds Form"}
            </h2>
            <p className="text-xs text-(--text-secondary)">
              {isReviewStep
                ? "Verify the payout details before submitting to the compliance queue."
                : "Submit an authorized request to withdraw cash from your depository balance."}
            </p>
          </div>
        </div>
        <Chip
          size="sm"
          variant="soft"
          className="text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 h-5"
        >
          {isReviewStep
            ? "Step 2 of 2"
            : withdrawalFeeRate === undefined
              ? "Fee unavailable"
              : withdrawalFeeRate === 0
                ? "Zero Fee Outflow"
                : `${withdrawalFeeRate}% Fee`}
        </Chip>
      </div>

      {/* Error Alert Banner */}
      {activeError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-(--error)/30 bg-(--error)/10 p-3.5 text-xs text-(--error) animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Withdrawal Notice</span>
            <p className="text-[11px] leading-relaxed opacity-90">{activeError}</p>
          </div>
        </div>
      )}

      {/* Review Confirmation Step */}
      {feeSettings &&
      !isFeeError &&
      maxWithdrawable !== undefined &&
      estimatedFee !== undefined &&
      totalDeduction !== undefined &&
      remainingEstimated !== undefined ? (
        isReviewStep ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/50 p-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-(--text-muted)" />
                Source Bank Account
              </span>
              <span className="font-mono font-bold text-(--text-primary)">
                {selectedAccount?.accountNumber} ({selectedAccount?.accountType || "Savings"})
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-(--text-muted)" />
                Disbursement Preference
              </span>
              <span className="font-semibold text-(--text-primary)">
                {channel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Withdrawal Amount
              </span>
              <span className="font-mono font-semibold text-(--text-primary)">
                {formatCurrency(numericAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Withdrawal Fee ({feeSettings.withdrawalFeeRate}%)
              </span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {estimatedFee === 0 ? "৳0.00 (Free)" : formatCurrency(estimatedFee)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-(--text-muted)" />
                Estimated Balance (After Approval)
              </span>
              <span className="font-semibold text-(--text-primary)">
                {formatCurrency(remainingEstimated)}
              </span>
            </div>

            {description.trim() && (
              <div className="flex items-center justify-between text-xs text-(--text-secondary)">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-(--text-muted)" />
                  Reference Note
                </span>
                <span className="italic text-(--text-primary) truncate max-w-xs">
                  &ldquo;{description.trim()}&rdquo;
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-(--border) flex items-center justify-between">
              <span className="text-xs font-semibold text-(--text-primary)">
                Total Withdrawal Deduction
              </span>
              <span className="text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
                -{formatCurrency(totalDeduction)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Funds remain in your account until approved by bank operators. Your balance is only debited upon approval.</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-(--border)">
            <Button
              type="button"
              variant="outline"
              isDisabled={isSubmitting}
              onPress={() => setIsReviewStep(false)}
              className="font-medium text-xs rounded-xl px-4 h-10 border-(--border) text-(--text-secondary) hover:bg-(--surface-secondary)"
            >
              Back to Edit
            </Button>

            <Button
              type="button"
              variant="primary"
              isDisabled={isSubmitting}
              onPress={() => handleFinalSubmit()}
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-(--primary) hover:bg-(--primary-hover) text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:border-(--primary)/40"
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <ArrowUpRight className="h-4 w-4" />
                  <span>Confirm &amp; Withdraw {formatCurrency(numericAmount)}</span>
                </>
              )}
            </Button>
          </div>
        </div>
        ) : (
        /* Edit Form Step */
        <form onSubmit={handleProceedToReview} className="space-y-5">
          {/* 1. Source Account Selector */}
          {accounts.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-(--text-primary)">
                Select Source Account
              </label>
              <select
                value={selectedAccount?.id ?? ""}
                onChange={(e) => onAccountChange(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-xl border border-(--border) bg-(--surface) px-3.5 py-2.5 text-xs font-semibold text-(--text-primary) outline-none transition focus:border-(--primary) focus:ring-2"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountNumber} ({acc.accountType} — {formatCurrency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Withdrawal Method / Channel Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-(--text-primary)">
                Disbursement Preference
              </label>
              <span className="text-[11px] text-(--text-muted)">
                Recorded for bank reviewer
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {WITHDRAWAL_CHANNELS.map((ch) => {
                const Icon = ch.icon;
                const isSelected = channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChannelChange(ch.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-(--primary) bg-(--primary-soft)/20 shadow-xs ring-1 ring-(--primary)/40/40 text-(--text-primary)"
                        : "border-(--border) bg-(--surface) text-(--text-secondary) hover:bg-(--surface-secondary)"
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? "bg-(--primary) text-white"
                          : "bg-(--surface-secondary) text-(--text-muted)"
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

          {/* 3. Withdrawal Amount & Quick Amount / Percentage Buttons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-(--text-primary)">
                Withdrawal Amount
              </label>
              <span className="text-xs text-(--text-muted)">
                Max Withdrawable:{" "}
                <strong className="text-amber-600 dark:text-amber-400 font-semibold">
                  {formatCurrency(maxWithdrawable)}
                </strong>
              </span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none font-bold text-sm text-(--text-muted)">
                ৳
              </div>
              <input
                type="number"
                min={1}
                step="any"
                required
                disabled={isSubmitting}
                value={amount}
                onChange={(e) => {
                  onAmountChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. 5,000"
                className="w-full h-10 pl-8 pr-3.5 rounded-xl border border-(--border) bg-(--surface) text-sm font-bold text-(--text-primary) placeholder:text-(--text-muted) placeholder:font-normal focus:outline-none focus:ring-2 focus:border-(--primary)/30 transition-all"
              />
            </div>

            {/* Quick Percentage & Amount Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="flex items-center gap-1 text-[11px] font-medium text-(--text-muted) mr-1">
                <Sparkles className="h-3 w-3 text-(--primary)" />
                Quick:
              </span>
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuickAmount(val)}
                  className="h-7 px-2.5 rounded-lg border border-(--border) bg-(--surface) text-[11px] font-semibold text-(--text-secondary) hover:border-(--primary) hover:text-(--primary) hover:bg-(--primary-soft) transition-colors cursor-pointer"
                >
                  +৳{val.toLocaleString("en-BD")}
                </button>
              ))}

              <div className="h-4 w-px bg-(--border) mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={() => handleSetQuickPercentage(0.25)}
                className="h-7 px-2 rounded-lg border border-(--border) bg-(--surface) text-[11px] font-semibold text-(--text-secondary) hover:border-(--primary) hover:text-(--primary) hover:bg-(--primary-soft) transition-colors cursor-pointer"
              >
                25%
              </button>
              <button
                type="button"
                onClick={() => handleSetQuickPercentage(0.5)}
                className="h-7 px-2 rounded-lg border border-(--border) bg-(--surface) text-[11px] font-semibold text-(--text-secondary) hover:border-(--primary) hover:text-(--primary) hover:bg-(--primary-soft) transition-colors cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => handleSetQuickPercentage(0.75)}
                className="h-7 px-2 rounded-lg border border-(--border) bg-(--surface) text-[11px] font-semibold text-(--text-secondary) hover:border-(--primary) hover:text-(--primary) hover:bg-(--primary-soft) transition-colors cursor-pointer"
              >
                75%
              </button>
              <button
                type="button"
                onClick={() => handleSetQuickPercentage(1)}
                className="h-7 px-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                Max
              </button>
            </div>

            {/* Live Remaining Balance Calculation Feedback */}
            {numericAmount > 0 && (
              <div
                className={`flex items-center justify-between text-xs px-3.5 py-2 rounded-xl border transition-colors ${
                  isOverBalance || isBreachingMin
                    ? "border-(--error)/30 bg-(--error)/10 text-(--error)"
                    : "border-(--border) bg-(--surface-secondary)/50 text-(--text-secondary)"
                }`}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  {isOverBalance || isBreachingMin ? (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  )}
                  {isOverBalance
                    ? "Exceeds total balance"
                    : isBreachingMin
                      ? "Breaches required minimum balance"
                      : "Estimated balance (after approval):"}
                </span>
                <span className="font-mono font-bold">
                  {isOverBalance
                    ? "Insufficient funds"
                    : isBreachingMin
                      ? `Min ৳${minBalance.toLocaleString("en-BD")} required`
                      : formatCurrency(remainingEstimated)}
                </span>
              </div>
            )}
          </div>

          {/* 4. Description or Reference */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-(--text-primary)">
              Description or Reason (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-(--text-muted)">
                <FileText className="h-4 w-4" />
              </div>
              <input
                type="text"
                disabled={isSubmitting}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="e.g. Branch cash counter pickup / Personal expense"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-(--border) bg-(--surface) text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:border-(--primary) focus:outline-none focus:ring-2 transition-all"
              />
            </div>
          </div>

          {/* Inactive Account Warning */}
          {selectedAccount && selectedAccount.status !== "Active" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Account Access Restricted:</span>
                <p className="text-[11px] leading-relaxed mt-0.5">
                  The selected account is currently <strong>{selectedAccount.status}</strong>. Withdrawals can only be accepted from Active accounts.
                </p>
              </div>
            </div>
          )}

          {/* Form Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-(--border)">
            <Button
              type="button"
              variant="outline"
              onPress={onCancel}
              className="font-medium text-xs rounded-xl px-4 h-10 border-(--border) text-(--text-secondary) hover:bg-(--surface-secondary)"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              isDisabled={isSubmitting || selectedAccount?.status !== "Active" || isOverBalance || isBreachingMin}
              className="gap-2 font-semibold text-xs rounded-xl px-5 h-10 bg-(--primary) hover:bg-(--primary-hover) text-white shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:border-(--primary)/40"
            >
              <span>Review Withdrawal Request</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
        )
      ) : isFeeLoading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-(--text-muted)">
          <Spinner size="sm" />
          <span>Loading transaction fee settings...</span>
        </div>
      ) : (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-(--error)/30 bg-(--error)/10 p-4 text-xs text-(--error)"
        >
          <div>
            <p className="font-bold">Unable to load transaction fee settings.</p>
            <p className="mt-1 text-[11px] leading-relaxed opacity-90">
              Fee settings are required before you can review or submit a withdrawal.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            isDisabled={isFeeFetching}
            onPress={() => {
              void refetchFeeSettings();
            }}
            className="shrink-0"
          >
            {isFeeFetching ? "Retrying..." : "Retry"}
          </Button>
        </div>
      )}
    </div>
  );
}
