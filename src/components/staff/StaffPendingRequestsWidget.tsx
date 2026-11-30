"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, Chip } from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import type { IDepositWithdrawalRequest } from "@/types/request.type";

interface IStaffPendingRequestsWidgetProps {
  requests: IDepositWithdrawalRequest[];
}

export default function StaffPendingRequestsWidget({
  requests,
}: IStaffPendingRequestsWidgetProps) {
  const pendingItems = requests
    .filter((r) => r.status === "Pending")
    .slice(0, 5);

  return (
    <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--border)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-[var(--text-primary)]">
              Pending Requests Queue
            </CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Awaiting staff verification
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/staff/requests"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {pendingItems.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No pending requests
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              All deposit and withdrawal requests have been reviewed.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {pendingItems.map((item) => {
              const isDeposit = item.type === "Deposit";
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--surface-secondary)]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isDeposit
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {isDeposit ? (
                        <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.customerName || item.customerEmail || "Customer"}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] font-mono truncate">
                        {item.accountNumber || "—"} • {item.type}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-sm font-bold ${
                          isDeposit
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {isDeposit ? "+" : "-"}৳
                        {Number(item.amount ?? 0).toLocaleString("en-BD")}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("en-BD", {
                              month: "short",
                              day: "numeric",
                            })
                          : "—"}
                      </p>
                    </div>
                    <Chip size="sm" variant="soft" color="warning" className="text-[11px] font-semibold">
                      Pending
                    </Chip>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
