"use client";

import React from "react";
import { Button, Chip } from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  X,
  XCircle,
} from "lucide-react";
import type { IDepositWithdrawalRequest } from "@/types/request.type";

interface IRequestDetailsModalProps {
  requestItem: IDepositWithdrawalRequest | null;
  isProcessing?: boolean;
  onClose: () => void;
  onApprove?: (item: IDepositWithdrawalRequest) => void;
  onReject?: (item: IDepositWithdrawalRequest) => void;
}

function getStatusColor(status: string) {
  switch (status) {
    case "Approved":
      return "success";
    case "Rejected":
      return "danger";
    default:
      return "warning";
  }
}

export default function RequestDetailsModal({
  requestItem,
  isProcessing = false,
  onClose,
  onApprove,
  onReject,
}: IRequestDetailsModalProps) {
  if (!requestItem) return null;

  const isDeposit = requestItem.type === "Deposit";
  const isPending = requestItem.status === "Pending";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-details-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isDeposit
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {isDeposit ? (
                <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="request-details-title"
                className="text-base font-bold text-[var(--text-primary)]"
              >
                {requestItem.type} Request Details
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-mono">
                ID: {requestItem.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="Close request details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          {/* Amount & Status Banner */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Requested Amount
              </p>
              <p
                className={`mt-0.5 text-2xl font-bold ${
                  isDeposit
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {isDeposit ? "+" : "-"}৳
                {Number(requestItem.amount ?? 0).toLocaleString("en-BD")}
              </p>
            </div>

            <Chip
              size="sm"
              variant="soft"
              color={getStatusColor(requestItem.status)}
              className="font-semibold"
            >
              {requestItem.status}
            </Chip>
          </div>

          {/* Metadata Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="text-[var(--text-muted)] font-medium">Customer</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {requestItem.customerName || "Customer"}
              </dd>
              {requestItem.customerEmail && (
                <dd className="text-[var(--text-muted)] truncate">
                  {requestItem.customerEmail}
                </dd>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="text-[var(--text-muted)] font-medium">
                Account Number
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[var(--text-primary)] select-all">
                {requestItem.accountNumber || "—"}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="text-[var(--text-muted)] font-medium">
                Submitted At
              </dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">
                {requestItem.createdAt
                  ? new Date(requestItem.createdAt).toLocaleString("en-BD", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "—"}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="text-[var(--text-muted)] font-medium">
                Account ID
              </dt>
              <dd className="mt-1 font-mono font-medium text-[var(--text-primary)] truncate">
                {requestItem.accountId || "—"}
              </dd>
            </div>
          </dl>

          {requestItem.description && (
            <div className="rounded-xl border border-[var(--border)] p-3 text-xs">
              <p className="font-medium text-[var(--text-muted)]">
                Customer Note / Reference
              </p>
              <p className="mt-1 text-[var(--text-primary)] leading-relaxed">
                {requestItem.description}
              </p>
            </div>
          )}

          {requestItem.status === "Rejected" && requestItem.rejectionReason && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-xs">
              <p className="font-medium text-rose-700 dark:text-rose-400">
                Rejection Reason
              </p>
              <p className="mt-1 text-[var(--text-primary)]">
                {requestItem.rejectionReason}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] px-6 py-4">
          <Button
            size="sm"
            variant="outline"
            onPress={onClose}
            isDisabled={isProcessing}
            className="rounded-xl border-[var(--border)] font-semibold cursor-pointer"
          >
            Close
          </Button>

          {isPending && onReject && (
            <Button
              size="sm"
              variant="outline"
              isDisabled={isProcessing}
              onPress={() => {
                onClose();
                onReject(requestItem);
              }}
              className="gap-1.5 rounded-xl border-rose-500/30 font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Reject</span>
            </Button>
          )}

          {isPending && onApprove && (
            <Button
              size="sm"
              variant="primary"
              isDisabled={isProcessing}
              onPress={() => {
                onClose();
                onApprove(requestItem);
              }}
              className="gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 !text-white font-semibold cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 text-white" aria-hidden="true" />
              <span className="text-white">Approve</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
