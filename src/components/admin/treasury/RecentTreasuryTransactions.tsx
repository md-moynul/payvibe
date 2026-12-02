"use client";

import React from "react";
import { Button, Card, CardContent, Chip } from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  FileSpreadsheet,
  Landmark,
  TrendingDown,
} from "lucide-react";
import type {
  ITreasuryLedgerEntry,
  TTreasuryEntryType,
} from "@/types/treasury.type";

interface RecentTreasuryTransactionsProps {
  entries: ITreasuryLedgerEntry[];
  isLoading?: boolean;
  onViewAll: () => void;
}

const TYPE_LABELS: Record<TTreasuryEntryType, string> = {
  INITIAL_CAPITAL: "Initial Capital",
  ADDITIONAL_CAPITAL: "Additional Capital",
  CUSTOMER_DEPOSIT: "Customer Deposit",
  CUSTOMER_WITHDRAWAL: "Customer Withdrawal",
  INTERNAL_TRANSFER: "Internal Transfer",
  DEPOSIT_FEE: "Deposit Fee",
  TRANSFER_FEE: "Transfer Fee",
  WITHDRAWAL_FEE: "Withdrawal Fee",
  BANK_EXPENSE: "Bank Expense",
  LOAN_DISBURSEMENT: "Loan Disbursement",
  LOAN_REPAYMENT: "Loan Repayment",
};

function getEntryIcon(entryType: TTreasuryEntryType) {
  switch (entryType) {
    case "INITIAL_CAPITAL":
    case "ADDITIONAL_CAPITAL":
      return Landmark;
    case "CUSTOMER_DEPOSIT":
    case "LOAN_REPAYMENT":
      return ArrowDownLeft;
    case "CUSTOMER_WITHDRAWAL":
    case "LOAN_DISBURSEMENT":
      return ArrowUpRight;
    case "BANK_EXPENSE":
      return TrendingDown;
    case "DEPOSIT_FEE":
    case "TRANSFER_FEE":
    case "WITHDRAWAL_FEE":
      return Banknote;
    default:
      return ArrowLeftRight;
  }
}

export default function RecentTreasuryTransactions({
  entries,
  isLoading = false,
  onViewAll,
}: RecentTreasuryTransactionsProps) {
  const recent = entries.slice(0, 5);

  return (
    <Card className="p-0 rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--text-primary)">
              Recent Treasury Transactions
            </h2>
            <p className="text-xs text-(--text-muted) mt-0.5">
              Latest immutable accounting entries across all banking workflows
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onPress={onViewAll}
            className="h-9 px-3.5 rounded-xl border-(--border) bg-(--surface-secondary)/50 hover:border-[#635BFF]/40 text-xs font-semibold text-[#635BFF] dark:text-[#8B83FF] self-start sm:self-auto cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <span>View Full Ledger</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-15 rounded-xl border border-(--border) bg-(--surface-secondary)/40 animate-pulse"
              />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="py-10 px-4 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-(--border) bg-(--surface-secondary)/30">
            <div className="h-11 w-11 rounded-2xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center mb-3">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-(--text-primary)">
              No Treasury transactions recorded yet
            </p>
            <p className="text-xs text-(--text-muted) mt-1 max-w-sm">
              Start by recording Initial Bank Capital or approving customer
              deposits, withdrawals, and loans.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-(--border) rounded-xl border border-(--border) overflow-hidden">
            {recent.map((entry) => {
              const Icon = getEntryIcon(entry.entryType);
              const dateLabel = new Date(entry.createdAt).toLocaleString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                },
              );
              const cashTone =
                entry.cashDelta > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : entry.cashDelta < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-(--text-muted)";

              return (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3.5 bg-(--surface) hover:bg-(--surface-secondary)/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center shrink-0">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-(--text-primary) truncate">
                          {TYPE_LABELS[entry.entryType] || entry.entryType}
                        </p>
                        <Chip
                          size="sm"
                          variant="soft"
                          color="success"
                          className="h-5 px-2 text-[11px] font-semibold"
                        >
                          Immutable
                        </Chip>
                      </div>
                      <p className="text-xs text-(--text-muted) truncate mt-0.5">
                        {entry.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pl-13 sm:pl-0">
                    <p className="text-sm font-bold font-mono text-(--text-primary)">
                      ৳{entry.amount.toLocaleString("en-BD")}
                    </p>
                    <p className={`text-xs font-mono ${cashTone}`}>
                      Cash:{" "}
                      {entry.cashDelta === 0
                        ? "৳0"
                        : `${entry.cashDelta > 0 ? "+" : "-"}৳${Math.abs(entry.cashDelta).toLocaleString("en-BD")}`}{" "}
                      · {dateLabel}
                    </p>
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
