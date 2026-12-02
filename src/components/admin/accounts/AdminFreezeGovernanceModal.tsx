"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Modal,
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
import type {
  IAccount,
  IUpdateAccountStatusPayload,
  TAccountStatus,
} from "@/types/account.type";
import { useUpdateAccountStatusMutation } from "@/redux/features/account";

interface IAdminFreezeGovernanceModalProps {
  isOpen: boolean;
  account: IAccount | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface IFreezeFormInnerProps {
  account: IAccount;
  isSaving: boolean;
  onSave: (payload: IUpdateAccountStatusPayload) => Promise<void>;
  onClose: () => void;
}

function FreezeFormInner({
  account,
  isSaving,
  onSave,
  onClose,
}: IFreezeFormInnerProps) {
  const isCurrentlyFrozen = account.status === "Frozen";
  const targetStatus: TAccountStatus = isCurrentlyFrozen ? "Active" : "Frozen";

  const [reason, setReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);

    try {
      await onSave({
        id: account.id,
        status: targetStatus,
        expectedStatus: account.status,
        reason:
          reason.trim() ||
          (isCurrentlyFrozen
            ? "Account unfrozen by Admin governance review"
            : "Account frozen by Admin governance review"),
      });

      toast.success(
        isCurrentlyFrozen
          ? `Account ${account.accountNumber} has been unfrozen and restored to Active.`
          : `Account ${account.accountNumber} has been frozen.`,
      );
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
          aria-label={
            isCurrentlyFrozen ? "Unfreeze Bank Account" : "Freeze Bank Account"
          }
          className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-2xl sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        >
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
            <h2 className="text-lg font-bold text-(--text-primary)">
              {isCurrentlyFrozen
                ? "Unfreeze Bank Account"
                : "Freeze Bank Account"}
            </h2>
            <p className="text-xs text-(--text-muted) mt-0.5">
              Account{" "}
              <span className="font-mono font-semibold text-(--text-primary)">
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
          isDisabled={isSaving}
          className="text-(--text-muted) hover:text-(--text-primary) cursor-pointer"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {errorMsg && (
        <Alert
          status="danger"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <AlertIndicator className="text-rose-600 dark:text-rose-400" />
          <AlertContent>
            <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
              {errorMsg}
            </AlertTitle>
          </AlertContent>
        </Alert>
      )}

      <form onSubmit={handleConfirm} className="space-y-4">
        <Alert
          status={isCurrentlyFrozen ? "success" : "warning"}
          className={
            isCurrentlyFrozen
              ? "rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-3 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100"
              : "rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-3 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100"
          }
        >
          <AlertIndicator
            className={
              isCurrentlyFrozen
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            }
          />
          <AlertContent>
            <AlertDescription
              className={
                isCurrentlyFrozen
                  ? "text-xs leading-relaxed text-emerald-900 dark:text-emerald-100/90"
                  : "text-xs leading-relaxed text-amber-900 dark:text-amber-100/90"
              }
            >
              {isCurrentlyFrozen
                ? "Restoring this account to Active will allow deposits, withdrawals, transfers, and loan operations according to standard PayVibe business rules."
                : "Freezing this account immediately blocks restricted financial operations including deposits, withdrawals, and fund transfers until an authorized Admin unfreezes it."}
            </AlertDescription>
          </AlertContent>
        </Alert>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-governance-reason"
            className="block text-xs font-semibold text-(--text-secondary)"
          >
            {isCurrentlyFrozen
              ? "Governance Note (Optional)"
              : "Reason for Freezing (Optional)"}
          </label>
          <textarea
            id="admin-governance-reason"
            rows={3}
            maxLength={300}
            disabled={isSaving}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isCurrentlyFrozen
                ? "e.g., Compliance review completed and cleared..."
                : "e.g., Unusual transaction activity pending Admin verification..."
            }
            className="w-full rounded-xl border border-(--border) bg-(--surface-secondary)/40 px-3.5 py-2.5 text-sm text-(--text-primary) outline-none transition placeholder:text-(--text-muted) focus:border-[#635BFF] focus:bg-(--surface) focus:ring-2 focus:ring-[#635BFF]/20 disabled:opacity-60"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-(--border)">
          <Button
            type="button"
            variant="outline"
            onPress={onClose}
            isDisabled={isSaving}
            className="h-9.5 px-4 rounded-xl border-(--border) text-(--text-primary) font-medium cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant={isCurrentlyFrozen ? "primary" : "danger"}
            isDisabled={isSaving}
            className={`h-9.5 px-4 rounded-xl font-semibold gap-1.5 !text-white shadow-xs cursor-pointer ${
              isCurrentlyFrozen
                ? "bg-[#635BFF] hover:bg-[#4F46E5]"
                : "bg-rose-600 hover:bg-rose-700"
            }`}
          >
            {isSaving ? (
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
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export default function AdminFreezeGovernanceModal({
  isOpen,
  account,
  onClose,
  onSuccess,
}: IAdminFreezeGovernanceModalProps) {
  const [updateAccountStatus] = useUpdateAccountStatusMutation();
  const [isSaving, setIsSaving] = useState(false);
  const saveLock = useRef(false);
  const activeAccountId = useRef(account?.id);
  useEffect(() => {
    activeAccountId.current = account?.id;
  }, [account?.id]);

  const saveStatus = async (payload: IUpdateAccountStatusPayload) => {
    if (saveLock.current) {
      throw new Error("An account status update is already in progress.");
    }
    saveLock.current = true;
    setIsSaving(true);
    try {
      await updateAccountStatus(payload).unwrap();
      onSuccess?.();
      if (activeAccountId.current === payload.id) onClose();
    } finally {
      saveLock.current = false;
      setIsSaving(false);
    }
  };

  if (!isOpen || !account) return null;

  return (
    <FreezeFormInner
      key={`${account.id}-${account.status}`}
      account={account}
      isSaving={isSaving}
      onSave={saveStatus}
      onClose={onClose}
    />
  );
}
