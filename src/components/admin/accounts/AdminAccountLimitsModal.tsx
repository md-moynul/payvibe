"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertIndicator,
  AlertTitle,
  Button,
  Modal,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sliders,
  X,
} from "lucide-react";
import type {
  IAccount,
  IUpdateAccountLimitsPayload,
} from "@/types/account.type";
import { useUpdateAccountLimitsMutation } from "@/redux/features/account";

interface IAdminAccountLimitsModalProps {
  isOpen: boolean;
  account: IAccount | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

interface ILimitsFormInnerProps {
  account: IAccount;
  isSaving: boolean;
  onSave: (payload: IUpdateAccountLimitsPayload) => Promise<void>;
  onClose: () => void;
}

function LimitsFormInner({
  account,
  isSaving,
  onSave,
  onClose,
}: ILimitsFormInnerProps) {
  const currentDailyLimit = Number(account.dailyLimit ?? 50000);
  const currentMinBalance = Number(account.minBalance ?? 0);
  const currentMaxSingle = Number(account.maxSingleTransaction ?? 25000);

  const [dailyLimit, setDailyLimit] = useState(String(currentDailyLimit));
  const [minBalance, setMinBalance] = useState(String(currentMinBalance));
  const [maxSingleTransaction, setMaxSingleTransaction] = useState(
    String(currentMaxSingle),
  );
  const [step, setStep] = useState<"edit" | "confirm">("edit");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedDaily = Number(dailyLimit);
  const parsedMin = Number(minBalance);
  const parsedMaxSingle = Number(maxSingleTransaction);

  const validateInputs = (): string | null => {
    if (
      dailyLimit.trim() === "" ||
      minBalance.trim() === "" ||
      maxSingleTransaction.trim() === ""
    ) {
      return "All limit fields are required.";
    }
    if (
      !Number.isFinite(parsedDaily) ||
      !Number.isFinite(parsedMin) ||
      !Number.isFinite(parsedMaxSingle)
    ) {
      return "Please enter valid numeric values for all limits.";
    }
    if (parsedDaily <= 0) {
      return "Daily transfer limit must be greater than ৳0.";
    }
    if (parsedMin < 0) {
      return "Minimum balance cannot be negative.";
    }
    if (parsedMaxSingle <= 0) {
      return "Maximum single transaction limit must be greater than ৳0.";
    }
    if (parsedMaxSingle > parsedDaily) {
      return "Maximum single transaction limit cannot exceed the daily transfer limit.";
    }
    if (
      parsedDaily === currentDailyLimit &&
      parsedMin === currentMinBalance &&
      parsedMaxSingle === currentMaxSingle
    ) {
      return "No limit values were changed.";
    }
    return null;
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const validationError = validateInputs();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setStep("confirm");
  };

  const handleConfirmSubmit = async () => {
    if (isSaving) return;
    setErrorMsg(null);
    const validationError = validateInputs();
    if (validationError) {
      setErrorMsg(validationError);
      setStep("edit");
      return;
    }

    try {
      await onSave({
        id: account.id,
        dailyLimit: parsedDaily,
        minBalance: parsedMin,
        maxSingleTransaction: parsedMaxSingle,
        expectedDailyLimit: currentDailyLimit,
        expectedMaxSingleTransaction: currentMaxSingle,
        expectedMinBalance: currentMinBalance,
      });

    } catch (err: unknown) {
      const apiMessage =
        typeof err === "object" &&
        err !== null &&
        "data" in err &&
        typeof (err as { data?: { message?: unknown } }).data?.message ===
          "string"
          ? (err as { data: { message: string } }).data.message
          : null;
      const message =
        apiMessage ||
        (err instanceof Error
          ? err.message
          : "Failed to update account limits.");
      setErrorMsg(message);
    }
  };

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!isSaving}
      isKeyboardDismissDisabled={isSaving}
      onOpenChange={(open) => {
        if (!open && !isSaving) onClose();
      }}
      className="bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="Adjust Account Limits"
          className="w-full max-w-lg rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-2xl sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {step === "edit"
                ? "Adjust Account Limits"
                : "Confirm Limit Changes"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Account{" "}
              <span className="font-mono font-semibold text-foreground">
                {account.accountNumber}
              </span>{" "}
              • {account.ownerName || "Customer Account"}
            </p>
          </div>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label="Close limit modal"
          onPress={onClose}
          isDisabled={isSaving}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {errorMsg && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>{errorMsg}</AlertTitle>
          </AlertContent>
        </Alert>
      )}

      {step === "edit" ? (
        <form onSubmit={handleReview} className="space-y-4">
          {/* Daily Transfer Limit */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="admin-daily-limit"
                className="font-semibold text-foreground"
              >
                Daily Transfer Limit (BDT)
              </label>
              <span className="text-muted-foreground tabular-nums">
                Current: {formatBdt(currentDailyLimit)}
              </span>
            </div>
            <input
              id="admin-daily-limit"
              type="number"
              min={0}
              step="any"
              required
              disabled={isSaving}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="h-10 w-full rounded-xl border border-(--border) bg-background px-3.5 text-sm font-medium text-foreground tabular-nums outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Maximum Single Transaction Limit */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="admin-max-single-limit"
                className="font-semibold text-foreground"
              >
                Max Single Transaction Limit (BDT)
              </label>
              <span className="text-muted-foreground tabular-nums">
                Current: {formatBdt(currentMaxSingle)}
              </span>
            </div>
            <input
              id="admin-max-single-limit"
              type="number"
              min={0}
              step="any"
              required
              disabled={isSaving}
              value={maxSingleTransaction}
              onChange={(e) => setMaxSingleTransaction(e.target.value)}
              className="h-10 w-full rounded-xl border border-(--border) bg-background px-3.5 text-sm font-medium text-foreground tabular-nums outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-[11px] text-muted-foreground">
              Must be greater than ৳0 and not exceed the daily transfer limit.
            </p>
          </div>

          {/* Minimum Balance */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="admin-min-balance"
                className="font-semibold text-foreground"
              >
                Minimum Balance Requirement (BDT)
              </label>
              <span className="text-muted-foreground tabular-nums">
                Current: {formatBdt(currentMinBalance)}
              </span>
            </div>
            <input
              id="admin-min-balance"
              type="number"
              min={0}
              step="any"
              required
              disabled={isSaving}
              value={minBalance}
              onChange={(e) => setMinBalance(e.target.value)}
              className="h-10 w-full rounded-xl border border-(--border) bg-background px-3.5 text-sm font-medium text-foreground tabular-nums outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onPress={onClose}
              isDisabled={isSaving}
              className="font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isDisabled={isSaving}
              className="font-semibold gap-1.5 cursor-pointer"
            >
              <span>Review Changes</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Summary of Governance Changes</span>
            </div>

            <div className="divide-y divide-border/60 text-xs">
              <div className="flex items-center justify-between py-2 gap-3">
                <span className="text-muted-foreground">Daily Transfer Limit</span>
                <div className="flex items-center gap-2 font-semibold tabular-nums">
                  <span className="text-muted-foreground line-through">
                    {formatBdt(currentDailyLimit)}
                  </span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-foreground">{formatBdt(parsedDaily)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between py-2 gap-3">
                <span className="text-muted-foreground">
                  Max Single Transaction
                </span>
                <div className="flex items-center gap-2 font-semibold tabular-nums">
                  <span className="text-muted-foreground line-through">
                    {formatBdt(currentMaxSingle)}
                  </span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-foreground">
                    {formatBdt(parsedMaxSingle)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between py-2 gap-3">
                <span className="text-muted-foreground">Minimum Balance</span>
                <div className="flex items-center gap-2 font-semibold tabular-nums">
                  <span className="text-muted-foreground line-through">
                    {formatBdt(currentMinBalance)}
                  </span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-foreground">{formatBdt(parsedMin)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              isDisabled={isSaving}
              onPress={() => setStep("edit")}
              className="font-medium cursor-pointer"
            >
              Back &amp; Edit
            </Button>
            <Button
              type="button"
              variant="primary"
              isDisabled={isSaving}
              onPress={handleConfirmSubmit}
              className="font-semibold gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirm &amp; Update</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export default function AdminAccountLimitsModal({
  isOpen,
  account,
  onClose,
  onSuccess,
}: IAdminAccountLimitsModalProps) {
  const [updateAccountLimits] = useUpdateAccountLimitsMutation();
  const [isSaving, setIsSaving] = useState(false);
  const saveLock = useRef(false);
  const activeAccountId = useRef(account?.id);
  useEffect(() => {
    activeAccountId.current = account?.id;
  }, [account?.id]);

  const saveLimits = async (payload: IUpdateAccountLimitsPayload) => {
    if (saveLock.current) {
      throw new Error("An account limits update is already in progress.");
    }
    saveLock.current = true;
    setIsSaving(true);
    try {
      await updateAccountLimits(payload).unwrap();
      toast.success(`Account limits updated.`);
      onSuccess?.();
      if (activeAccountId.current === payload.id) onClose();
    } finally {
      saveLock.current = false;
      setIsSaving(false);
    }
  };

  if (!isOpen || !account) return null;

  return (
    <LimitsFormInner
      key={`${account.id}-${account.dailyLimit}-${account.minBalance}-${account.maxSingleTransaction}`}
      account={account}
      isSaving={isSaving}
      onSave={saveLimits}
      onClose={onClose}
    />
  );
}
