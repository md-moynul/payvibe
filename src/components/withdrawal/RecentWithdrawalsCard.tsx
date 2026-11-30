"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Chip } from "@heroui/react";
import type { IDepositWithdrawalRequest } from "@/types/request.type";

interface IRecentWithdrawalsCardProps {
  withdrawals: IDepositWithdrawalRequest[];
  onViewAll?: () => void;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function RecentWithdrawalsCard({
  withdrawals,
  onViewAll,
}: IRecentWithdrawalsCardProps) {
  const getStatusChip = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return (
          <Chip
            size="sm"
            variant="soft"
            color="success"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Approved
            </span>
          </Chip>
        );
      case "pending":
        return (
          <Chip
            size="sm"
            variant="soft"
            color="warning"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Pending Review
            </span>
          </Chip>
        );
      default:
        return (
          <Chip
            size="sm"
            variant="soft"
            color="danger"
            className="text-[10px] font-semibold h-5"
          >
            <span className="flex items-center gap-1">
              <XCircle className="h-3 w-3" />
              {status || "Rejected"}
            </span>
          </Chip>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Recent Withdrawal Requests
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Live verification status of your outbound cash and transfer requests
          </p>
        </div>

        {onViewAll ? (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
          >
            <span>View All Records</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <Link
            href="/dashboard/customer/deposits-withdrawals"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            <span>View All Records</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {withdrawals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)] mb-3">
            <Clock className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No recent withdrawal requests
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
            When you submit requests to withdraw funds from your bank accounts, they will be tracked here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] text-sm">
          {withdrawals.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-xl transition-colors hover:bg-[var(--surface-secondary)]/50"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)] select-all">
                    REQ-{item.id.slice(-6).toUpperCase()}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                    <ArrowUpRight className="h-3 w-3" />
                    Withdrawal
                  </span>
                  {getStatusChip(item.status)}
                </div>

                <p className="text-xs text-[var(--text-secondary)]">
                  Account:{" "}
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {item.accountNumber || "Primary Account"}
                  </span>
                  {item.description && (
                    <span className="text-[var(--text-muted)]">
                      {" "}• {item.description}
                    </span>
                  )}
                  {item.createdAt && (
                    <span className="text-[var(--text-muted)]">
                      {" "}•{" "}
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </p>

                {item.status === "Rejected" && item.rejectionReason && (
                  <p className="flex items-center gap-1.5 text-xs text-[var(--error)] mt-1">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Rejection Reason: {item.rejectionReason}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400">
                  -{formatCurrency(Number(item.amount ?? 0))}
                </span>

                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] text-[var(--text-muted)] text-[11px] font-medium">
                  <FileText className="h-3 w-3" />
                  <span>Request</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
