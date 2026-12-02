"use client";

import React, {  useState } from "react";
import {
  Button,
  Spinner,
  Alert,
  AlertIndicator,
  AlertContent,
  AlertTitle,
  AlertDescription,
  toast,
} from "@heroui/react";
import { X, Snowflake, ShieldAlert } from "lucide-react";

// TODO: Connect Freeze action to PATCH /api/accounts/[id] or RTK Query status mutation

interface IFreezeAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName?: string;
  customerEmail?: string;
  accountId?: string;
  onAccountFrozen?: () => void;
}

export default function FreezeAccountModal({
  isOpen,
  onClose,
  customerName = "",
  customerEmail = "",
  accountId = "",
  onAccountFrozen,
}: IFreezeAccountModalProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setReason("");
    setErrorMsg(null);
    onClose();
  };

  const handleConfirmFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const targetId = accountId || encodeURIComponent(customerEmail);
      const res = await fetch(`/api/accounts/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Frozen",
          reason: reason.trim() || "Account frozen by staff/admin",
        }),
      });

      const result = await res.json();
      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Failed to freeze bank account.");
      }

      setReason("");
      setErrorMsg(null);
      onAccountFrozen?.();
      toast.success("Account frozen successfully");
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-(--text-primary)">
                Freeze Bank Account
              </h2>
              <p className="text-xs text-(--text-muted) mt-0.5">
                Temporarily freeze transactions for{" "}
                <span className="font-medium text-(--text-primary)">
                  {customerName || customerEmail}
                </span>
                .
              </p>
            </div>
          </div>

          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="Close modal"
            onPress={handleClose}
            isDisabled={submitting}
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

        <form onSubmit={handleConfirmFreeze} className="space-y-4">
          <Alert
            status="warning"
            className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-3 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100"
          >
            <AlertIndicator className="text-amber-600 dark:text-amber-400" />
            <AlertContent>
              <AlertDescription className="text-xs leading-relaxed text-amber-900 dark:text-amber-100/90">
                Freezing an account temporarily pauses deposits, withdrawals, and
                fund transfers until reviewed and unfrozen by an authorized
                administrator or bank staff.
              </AlertDescription>
            </AlertContent>
          </Alert>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-(--text-secondary)">
              Reason for Freezing (Optional)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Pending verification or unusual transaction review..."
              className="w-full rounded-xl border border-(--border) bg-(--surface-secondary)/40 px-3.5 py-2.5 text-sm text-(--text-primary) outline-none transition placeholder:text-(--text-muted) focus:border-[#635BFF] focus:bg-(--surface) focus:ring-2 focus:ring-[#635BFF]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-(--border)">
            <Button
              type="button"
              variant="outline"
              onPress={handleClose}
              isDisabled={submitting}
              className="h-9.5 px-4 rounded-xl border-(--border) text-(--text-primary) font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isDisabled={submitting}
              className="h-9.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 !text-white font-semibold gap-2 shadow-xs cursor-pointer"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>Freezing...</span>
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
    </div>
  );
}
