"use client";

import React from "react";
import { Receipt, ArrowRight, Clock, CheckCircle2, ArrowUpRight } from "lucide-react";
import { Chip } from "@heroui/react";
import type { ITransaction } from "@/types/transaction.type";

interface IRecentTransfersCardProps {
  transfers: ITransaction[];
  onViewReceipt: (txn: ITransaction) => void;
  onViewAll: () => void;
}

const formatCurrency = (val: number) => {
  return `৳${Number(val ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function RecentTransfersCard({
  transfers,
  onViewReceipt,
  onViewAll,
}: IRecentTransfersCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Recent Outgoing Transfers
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Your most recent peer-to-peer transfers and outbound settlements
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
        >
          <span>View All Transactions</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {transfers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)] mb-3">
            <Clock className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No recent transfers
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
            Outgoing peer-to-peer transfers sent from your accounts will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] text-sm">
          {transfers.map((txn) => (
            <div
              key={txn.id || txn.transactionId}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-xl transition-colors hover:bg-[var(--surface-secondary)]/50"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)] select-all">
                    {txn.transactionId}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/20 bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                    <ArrowUpRight className="h-3 w-3" />
                    Outgoing
                  </span>
                  <Chip
                    size="sm"
                    variant="soft"
                    color={txn.status === "Completed" ? "success" : "warning"}
                    className="text-[10px] h-5"
                  >
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {txn.status || "Completed"}
                    </span>
                  </Chip>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">
                  Recipient Account:{" "}
                  <span className="font-mono font-semibold text-[var(--text-primary)] uppercase">
                    {txn.receiverAccount || "—"}
                  </span>
                  {txn.createdAt && (
                    <span className="text-[var(--text-muted)]">
                      {" "}•{" "}
                      {new Date(txn.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  -{formatCurrency(Number(txn.amount ?? 0))}
                </span>

                <button
                  type="button"
                  onClick={() => onViewReceipt(txn)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 hover:bg-[var(--surface)] text-xs font-medium transition-colors cursor-pointer"
                  title="View digital receipt"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  <span>Receipt</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
