"use client";

import React from "react";
import { Card } from "@heroui/react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  CheckCircle2,
  Landmark,
} from "lucide-react";

interface IStaffOverviewStatsGridProps {
  pendingRequestsCount: number;
  approvedRequestsCount: number;
  rejectedRequestsCount: number;
  reviewLoansCount: number;
  recentTransactionsCount: number;
  flaggedTxnsCount: number;
}

export default function StaffOverviewStatsGrid({
  pendingRequestsCount,
  approvedRequestsCount,
  rejectedRequestsCount,
  reviewLoansCount,
  recentTransactionsCount,
  flaggedTxnsCount,
}: IStaffOverviewStatsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
        <div className="flex flex-row items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ArrowUpDown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
              Pending Requests
            </span>
            <span className="block text-xl sm:text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums truncate">
              {pendingRequestsCount}
            </span>
            <span className="block text-[11px] text-[var(--text-secondary)] truncate">
              Deposit &amp; withdrawal queue
            </span>
          </div>
        </div>
      </Card>

      <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
        <div className="flex flex-row items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
              Processed Requests
            </span>
            <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
              {approvedRequestsCount + rejectedRequestsCount}
            </span>
            <span className="block text-[11px] text-[var(--text-secondary)] truncate">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {approvedRequestsCount} approved
              </span>{" "}
              •{" "}
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                {rejectedRequestsCount} rejected
              </span>
            </span>
          </div>
        </div>
      </Card>

      <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
        <div className="flex flex-row items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
              Loans To Review
            </span>
            <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
              {reviewLoansCount}
            </span>
            <span className="block text-[11px] text-[var(--text-secondary)] truncate">
              Pending &amp; Under Review
            </span>
          </div>
        </div>
      </Card>

      <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
        <div className="flex flex-row items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
              Monitored Txns
            </span>
            <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
              {recentTransactionsCount}
            </span>
            <span className="block text-[11px] text-[var(--text-secondary)] truncate">
              {flaggedTxnsCount > 0 ? (
                <span className="text-rose-600 dark:text-rose-400 font-medium">
                  {flaggedTxnsCount} flagged
                </span>
              ) : (
                "No flagged items on page"
              )}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
