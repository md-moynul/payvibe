"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, Chip } from "@heroui/react";
import { Activity, ArrowRight, Flag } from "lucide-react";
import type { ITransaction } from "@/types/transaction.type";

interface IStaffRecentActivityWidgetProps {
  transactions: ITransaction[];
}

function getStatusColor(status: string, flagged?: boolean) {
  if (flagged || status === "Flagged") return "danger";
  if (status === "Completed") return "success";
  if (status === "Pending") return "warning";
  return "default";
}

export default function StaffRecentActivityWidget({
  transactions,
}: IStaffRecentActivityWidgetProps) {
  const recentItems = transactions.slice(0, 5);

  return (
    <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--border)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-[var(--text-primary)]">
              Recent Financial Activity
            </CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Latest system ledger entries
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/staff/transactions"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
        >
          <span>View Ledger</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {recentItems.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No recent transactions
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Recent deposits, withdrawals, transfers, and loan events will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {recentItems.map((txn) => {
              const isFlagged = Boolean(txn.flagged || txn.status === "Flagged");
              return (
                <div
                  key={txn.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--surface-secondary)]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {txn.type}
                      </p>
                      {isFlagged && (
                        <Flag
                          className="h-3.5 w-3.5 text-rose-500 shrink-0"
                          aria-label="Flagged transaction"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] font-mono truncate">
                      {txn.transactionId}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        ৳{Number(txn.amount ?? 0).toLocaleString("en-BD")}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {txn.createdAt
                          ? new Date(txn.createdAt).toLocaleDateString("en-BD", {
                              month: "short",
                              day: "numeric",
                            })
                          : "—"}
                      </p>
                    </div>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={getStatusColor(txn.status, txn.flagged)}
                      className="text-[11px] font-semibold"
                    >
                      {isFlagged ? "Flagged" : txn.status}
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
