"use client";

import React from "react";
import { Card, CardContent, Chip } from "@heroui/react";
import { Landmark, ShieldCheck, Vault, Wallet } from "lucide-react";
import type { ITreasurySummary } from "@/types/treasury.type";

interface TreasuryAccountsPanelProps {
  summary?: ITreasurySummary;
  isLoading?: boolean;
}

function formatBDT(value: number): string {
  return `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function TreasuryAccountsPanel({
  summary,
  isLoading = false,
}: TreasuryAccountsPanelProps) {
  const totalCapital =
    (summary?.initialBankCapital ?? 0) + (summary?.additionalCapital ?? 0);

  const subBuckets = [
    {
      label: "Capital Reserves",
      sub: `Initial ${formatBDT(summary?.initialBankCapital ?? 0)} · Add'l ${formatBDT(summary?.additionalCapital ?? 0)}`,
      value: formatBDT(totalCapital),
      icon: Landmark,
      tone: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF]",
    },
    {
      label: "Customer Liabilities",
      sub: "Net customer deposit balances",
      value: formatBDT(summary?.customerDepositLiabilities ?? 0),
      icon: Wallet,
      tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    },
    {
      label: "Loan Receivables",
      sub: "Active disbursed principal",
      value: formatBDT(summary?.outstandingLoans ?? 0),
      icon: ShieldCheck,
      tone: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
  ];

  return (
    <Card className="p-0 rounded-2xl border border-(--border) bg-(--surface) shadow-sm h-full">
      <CardContent className="p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-(--text-primary)">
                Treasury Accounts
              </h2>
              <p className="text-xs text-(--text-muted) mt-0.5">
                Live ledger-derived positions
              </p>
            </div>
            <Chip
              size="sm"
              variant="soft"
              color="default"
              className="text-xs font-semibold h-6 px-2.5"
            >
              Ledger-derived
            </Chip>
          </div>

          {/* Primary Bank Cash Vault Card */}
          <div className="rounded-2xl bg-linear-to-br from-[#635BFF] via-[#564EEB] to-[#4338CA] p-5 text-white shadow-md relative overflow-hidden">
            <div
              className="absolute inset-0 bg-[radial-gradient(#ffffff1f_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-white/90">
                <span className="font-semibold flex items-center gap-1.5">
                  <Vault className="h-4 w-4" aria-hidden="true" />
                  Main Bank Cash Vault
                </span>
                <span className="font-mono text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
                  BDT
                </span>
              </div>
              {isLoading ? (
                <div className="h-9 w-44 rounded-lg bg-white/20 animate-pulse" />
              ) : (
                <p className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {formatBDT(summary?.mainBankCashBalance ?? 0)}
                </p>
              )}
              <p className="text-xs text-white/85 pt-1 border-t border-white/15">
                {isLoading
                  ? "Ledger summary unavailable"
                  : `${summary?.totalEntries ?? 0} immutable journal ${(summary?.totalEntries ?? 0) === 1 ? "entry" : "entries"}`}
              </p>
            </div>
          </div>

          {/* Segregated Accounting Buckets */}
          <div className="space-y-2.5">
            {subBuckets.map((bucket) => {
              const Icon = bucket.icon;
              return (
                <div
                  key={bucket.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-(--border) bg-(--surface-secondary)/50 px-4 py-3 hover:border-[#635BFF]/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${bucket.tone}`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-(--text-primary) truncate">
                        {bucket.label}
                      </p>
                      <p className="text-xs text-(--text-muted) truncate">
                        {bucket.sub}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold font-mono text-(--text-primary) shrink-0">
                    {isLoading ? "—" : bucket.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
