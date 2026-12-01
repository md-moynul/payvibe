"use client";

import React, { useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Spinner,
  toast,
} from "@heroui/react";
import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  X,
} from "lucide-react";
import type { IAccount, TAccountStatus } from "@/types/account.type";
import { useUpdateAccountStatusMutation } from "@/redux/features/account";

interface IAdminFreezeGovernanceModalProps {
  isOpen: boolean;
  account: IAccount | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface IFreezeFormInnerProps {
  account: IAccount;
  onClose: () => void;
  onSuccess?: () => void;
}

function FreezeFormInner({
  account,
  onClose,
  onSuccess,
}: IFreezeFormInnerProps) {
  const isCurrentlyFrozen = account.status === "Frozen";
  const targetStatus: TAccountStatus = isCurrentlyFrozen ? "Active" : "Frozen";

  const [reason, setReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updateAccountStatus, { isLoading }] = useUpdateAccountStatusMutation();

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);

    try {
      await updateAccountStatus({
        id: account.id,
        status: targetStatus,
        expectedStatus: account.status,
        reason:
          reason.trim() ||
          (isCurrentlyFrozen
            ? "Account unfrozen by Admin governance review"
            : "Account frozen by Admin governance review"),
      }).unwrap();

      toast.success(
        isCurrentlyFrozen
          ? `Account ${account.accountNumber} has been unfrozen and restored to Active.`
          : `Account ${account.accountNumber} has been frozen.`,
      );
      onSuccess?.();
      onClose();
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
          : "Failed to update account status.");
      setErrorMsg(message);
      toast.danger(message);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isCurrentlyFrozen
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            }`}
          >
            {isCurrentlyFrozen ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {isCurrentlyFrozen
                ? "Unfreeze Bank Account"
                : "Freeze Bank Account"}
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
          aria-label="Close governance modal"
          onPress={onClose}
          isDisabled={isLoading}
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

      <form onSubmit={handleConfirm} className="space-y-4">
        <Alert status={isCurrentlyFrozen ? "success" : "warning"}>
          <AlertIndicator />
          <AlertContent>
            <AlertDescription>
              {isCurrentlyFrozen
                ? "Restoring this account to Active will allow deposits, withdrawals, transfers, and loan operations according to standard PayVibe business rules."
                : "Freezing this account immediately blocks restricted financial operations including deposits, withdrawals, and fund transfers until an authorized Admin unfreezes it."}
            </AlertDescription>
          </AlertContent>
        </Alert>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-governance-reason"
            className="block text-xs font-semibold text-foreground"
          >
            {isCurrentlyFrozen
              ? "Governance Note (Optional)"
              : "Reason for Freezing (Optional)"}
          </label>
          <textarea
            id="admin-governance-reason"
            rows={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isCurrentlyFrozen
                ? "e.g., Compliance review completed and cleared..."
                : "e.g., Unusual transaction activity pending Admin verification..."
            }
            className="w-full rounded-xl border border-[var(--border)] bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            onPress={onClose}
            isDisabled={isLoading}
            className="font-medium cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant={isCurrentlyFrozen ? "primary" : "danger-soft"}
            isDisabled={isLoading}
            className="font-semibold gap-1.5 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Spinner size="sm" color="current" />
                <span>
                  {isCurrentlyFrozen ? "Unfreezing..." : "Freezing..."}
                </span>
              </>
            ) : isCurrentlyFrozen ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm Unfreeze</span>
              </>
            ) : (
              <>
                <Snowflake className="h-4 w-4" />
                <span>Confirm Freeze</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function AdminFreezeGovernanceModal({
  isOpen,
  account,
  onClose,
  onSuccess,
}: IAdminFreezeGovernanceModalProps) {
  if (!isOpen || !account) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={
        account.status === "Frozen"
          ? "Unfreeze Bank Account"
          : "Freeze Bank Account"
      }
    >
      <FreezeFormInner
        key={`${account.id}-${account.status}`}
        account={account}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </div>
  );
}
