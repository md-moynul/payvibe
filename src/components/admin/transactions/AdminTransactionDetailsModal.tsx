"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Chip, Modal, toast } from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  FileText,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import type { IAdminAuditTransaction } from "@/redux/features/admin/admin.api";
import { useUpdateTransactionMutation } from "@/redux/features/transaction/transaction.api";

interface IAdminTransactionDetailsModalProps {
  transaction: IAdminAuditTransaction | null;
  onClose: () => void;
}

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function formatDateTime(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Dhaka",
    timeZoneName: "short",
  });
}

function getStatusColor(status: string) {
  switch (status) {
    case "Completed":
      return "success" as const;
    case "Pending":
      return "warning" as const;
    case "Flagged":
    case "Failed":
    case "Reversed":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

export default function AdminTransactionDetailsModal({
  transaction,
  onClose,
}: IAdminTransactionDetailsModalProps) {
  const [copiedTransactionId, setCopiedTransactionId] = useState<
    string | null
  >(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showFlagReason, setShowFlagReason] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [updateTransaction, { isLoading: isUpdating }] =
    useUpdateTransactionMutation();
  const isFlagged = Boolean(transaction?.flagged);
  const persistedFlagReason = transaction?.flagReason ?? "";

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const clearCopyTimer = () => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  const handleClose = () => {
    if (isUpdating) return;
    clearCopyTimer();
    setCopiedTransactionId(null);
    onClose();
  };

  if (!transaction) return null;

  const isCredit =
    transaction.type === "Deposit" ||
    transaction.type === "Opening Balance" ||
    transaction.type === "Loan Disbursement";

  const handleCopyTxnId = async () => {
    try {
      await navigator.clipboard.writeText(transaction.transactionId);
      clearCopyTimer();
      setCopiedTransactionId(transaction.id);
      copyTimerRef.current = setTimeout(
        () => {
          copyTimerRef.current = null;
          setCopiedTransactionId((current) =>
            current === transaction.id ? null : current,
          );
        },
        1800,
      );
    } catch {
      toast.danger("Unable to copy transaction ID. Please copy it manually.");
    }
  };

  const handleToggleFlag = async () => {
    if (!isFlagged && !showFlagReason) {
      setShowFlagReason(true);
      return;
    }
    if (!isFlagged && !flagReason.trim()) {
      toast.danger("Please provide a reason for flagging this transaction.");
      return;
    }

    try {
      const res = await updateTransaction({
        id: transaction.id,
        flagged: !isFlagged,
        ...(!isFlagged ? { flagReason: flagReason.trim() } : {}),
      }).unwrap();
      const nextFlagged = !isFlagged;
      setShowFlagReason(false);
      setFlagReason("");
      toast.success(
        res.message ||
          (nextFlagged
            ? "Transaction flagged for Admin review."
            : "Transaction flag removed."),
      );
    } catch (error: unknown) {
      const message =
        (error as { data?: { message?: string } })?.data?.message ||
        "Failed to update transaction flag.";
      toast.danger(message);
    }
  };

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!isUpdating}
      onOpenChange={(open) => {
        if (!open && !isUpdating) handleClose();
      }}
      className="bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-labelledby="admin-txn-details-title"
          className="w-full max-w-lg rounded-2xl border border-(--border) bg-(--surface) shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isCredit
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
              }`}
            >
              {isCredit ? (
                <ArrowDownLeft className="h-5 w-5" />
              ) : transaction.type === "Withdrawal" ? (
                <ArrowUpRight className="h-5 w-5" />
              ) : (
                <ArrowLeftRight className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="admin-txn-details-title"
                  className="text-base font-bold text-foreground"
                >
                  Ledger Audit Record
                </h2>
                <Chip
                  size="sm"
                  variant="soft"
                  color={getStatusColor(transaction.status)}
                  className="font-semibold text-[11px]"
                >
                  {transaction.status}
                </Chip>
                {isFlagged && (
                  <Chip
                    size="sm"
                    variant="soft"
                    color="danger"
                    className="font-semibold text-[11px]"
                  >
                    Flagged
                  </Chip>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                <span className="truncate">{transaction.transactionId}</span>
                <button
                  type="button"
                  onClick={handleCopyTxnId}
                  className="rounded p-0.5 hover:bg-muted hover:text-foreground transition cursor-pointer"
                  aria-label="Copy Transaction ID"
                >
                  {copiedTransactionId === transaction.id ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={handleClose}
            isDisabled={isUpdating}
            aria-label="Close transaction details"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-4 p-6 overflow-y-auto text-xs">
          {/* Amount & Fee */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Transaction Amount
              </span>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                {formatBdt(transaction.amount)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Fee: {formatBdt(transaction.fee)}
              </p>
            </div>

            <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Type &amp; Timestamp
              </span>
              <p className="mt-1 text-sm font-bold text-foreground">
                {transaction.type}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <Calendar className="h-3 w-3 shrink-0" />
                <span>{formatDateTime(transaction.createdAt)}</span>
              </p>
            </div>
          </div>

          {/* Sender / Receiver & Account */}
          <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-3">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
              <Landmark className="h-3.5 w-3.5 text-primary" />
              <span>Account &amp; Routing Details</span>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Sender Account</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {transaction.senderAccount || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Receiver Account</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {transaction.receiverAccount || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Primary Account</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {transaction.accountNumber || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground break-all">
                  {transaction.reference}
                </dd>
              </div>
            </dl>
          </div>

          {/* Customer Info */}
          <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
              <User className="h-3.5 w-3.5 text-primary" />
              <span>Customer Context</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <span className="text-muted-foreground">Customer Name</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {transaction.customerName}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Customer Email</span>
                <p className="mt-0.5 font-semibold text-foreground break-all">
                  {transaction.customerEmail || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Description & Flag Notice */}
          <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-foreground">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span>Ledger Memo</span>
            </div>
            <p className="text-foreground leading-relaxed">
              {transaction.description || "No memo recorded."}
            </p>
            {isFlagged && persistedFlagReason && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-2.5 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Flag Reason: </span>
                  <span>                  {persistedFlagReason}</span>
                </div>
              </div>
            )}
          </div>

          {showFlagReason && !isFlagged && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
              <label
                htmlFor="admin-transaction-flag-reason"
                className="mb-1.5 block text-[11px] font-semibold text-foreground"
              >
                Flag Reason (Required)
              </label>
              <textarea
                id="admin-transaction-flag-reason"
                rows={2}
                value={flagReason}
                disabled={isUpdating}
                onChange={(event) => setFlagReason(event.target.value)}
                placeholder="Describe why this transaction requires review"
                className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-rose-500"
              />
            </div>
          )}

          {/* Immutable Notice */}
          <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 px-3.5 py-2.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Immutable read-only audit record</span>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant={isFlagged ? "outline" : "danger"}
                onPress={handleToggleFlag}
                isDisabled={isUpdating}
                className="h-7 gap-1 px-3 text-xs font-medium cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {isUpdating
                  ? "Saving..."
                  : isFlagged
                    ? "Remove flag"
                    : showFlagReason
                      ? "Confirm flag"
                      : "Flag transaction"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onPress={handleClose}
                isDisabled={isUpdating}
                className="h-7 px-3 text-xs font-medium cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
