"use client";

import React, { useState } from "react";
import { Chip } from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  KeyRound,
  Landmark,
  Lock,
  ShieldCheck,
  Wallet,
} from "lucide-react";

type PreviewTab = "accounts" | "transfers" | "loans";

const PREVIEW_TABS: { id: PreviewTab; label: string; icon: React.ElementType }[] =
  [
    { id: "accounts", label: "Accounts", icon: Wallet },
    { id: "transfers", label: "Transfers", icon: ArrowLeftRight },
    { id: "loans", label: "Loans", icon: Landmark },
  ];

export default function HeroDashboardPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("accounts");

  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Subtle outer glow */}
      <div
        className="absolute -inset-px rounded-3xl bg-linear-to-b from-[#635BFF]/25 via-[#8B83FF]/10 to-transparent blur-sm pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative rounded-3xl border border-(--border) bg-(--surface) shadow-2xl overflow-hidden">
        {/* Browser / Portal Chrome Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-(--border) bg-(--surface-secondary)/70">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 text-[11px] font-mono text-(--text-muted) hidden sm:inline">
              payvibe / customer-portal
            </span>
          </div>

          <Chip
            size="sm"
            variant="soft"
            color="success"
            className="h-6 px-2.5 text-[11px] font-semibold"
          >
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              RBAC + ACID
            </span>
          </Chip>
        </div>

        {/* Interactive Portal Switcher */}
        <div className="px-4 sm:px-5 pt-4">
          <div
            role="tablist"
            aria-label="PayVibe portal preview"
            className="grid grid-cols-3 gap-1 rounded-xl border border-(--border) bg-(--surface-secondary) p-1"
          >
            {PREVIEW_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-(--surface) text-[#635BFF] dark:text-[#8B83FF] shadow-xs border border-(--border)/60"
                      : "text-(--text-secondary) hover:text-(--text-primary)"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preview Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {activeTab === "accounts" && (
            <>
              <div className="rounded-2xl bg-linear-to-br from-[#635BFF] via-[#564EEB] to-[#4338CA] p-5 text-white shadow-md relative overflow-hidden">
                <div
                  className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between text-xs text-white/85">
                    <span className="font-medium uppercase tracking-wider">
                      Account Governance
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      KYC Verified
                    </span>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-bold tracking-tight">
                      Savings, Current &amp; Business
                    </p>
                    <p className="text-xs text-white/80 mt-0.5">
                      Configurable daily transfer limits, minimum balance
                      guards, and status controls.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-(--text-muted)">
                  Ledger Workflow Feed
                </p>
                {[
                  {
                    title: "PIN-Verified Fund Transfer",
                    meta: "Daily limit & balance verified atomically",
                    badge: "Completed",
                    icon: ArrowUpRight,
                    tone: "text-[#635BFF] dark:text-[#8B83FF] bg-[#635BFF]/10",
                  },
                  {
                    title: "Deposit Request Settlement",
                    meta: "Staff reviewed -> Admin & ledger recorded",
                    badge: "Approved",
                    icon: ArrowDownLeft,
                    tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
                  },
                ].map((row) => {
                  const RowIcon = row.icon;
                  return (
                    <div
                      key={row.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-(--border) bg-(--surface-secondary)/50 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${row.tone}`}
                        >
                          <RowIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-(--text-primary) truncate">
                            {row.title}
                          </p>
                          <p className="text-[11px] text-(--text-muted) truncate">
                            {row.meta}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        {row.badge}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === "transfers" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-(--border) bg-(--surface-secondary)/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-(--text-primary)">
                    PIN-Protected Transfer Pipeline
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#635BFF] dark:text-[#8B83FF]">
                    <KeyRound className="h-3 w-3" aria-hidden="true" />
                    PIN Required
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      label: "1. Account Status",
                      value: "Active & Unfrozen Check",
                    },
                    {
                      label: "2. Limit Guard",
                      value: "Daily & Single-Tx Ceiling",
                    },
                    {
                      label: "3. Security Gate",
                      value: "Hashed Transaction PIN",
                    },
                    {
                      label: "4. Settlement",
                      value: "Atomic Debit + Credit",
                    },
                  ].map((step) => (
                    <div
                      key={step.label}
                      className="rounded-xl border border-(--border) bg-(--surface) p-3"
                    >
                      <p className="text-[11px] font-medium text-(--text-muted)">
                        {step.label}
                      </p>
                      <p className="text-xs font-semibold text-(--text-primary) mt-0.5">
                        {step.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-(--border) bg-(--surface-secondary)/40 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 text-(--text-secondary)">
                  <Lock className="h-3.5 w-3.5 text-[#635BFF] dark:text-[#8B83FF]" />
                  Idempotent ledger entry &amp; printable receipt
                </span>
                <span className="font-semibold text-[#635BFF] dark:text-[#8B83FF]">
                  Protected
                </span>
              </div>
            </div>
          )}

          {activeTab === "loans" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-(--border) bg-(--surface-secondary)/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-(--text-primary)">
                    Loan Origination &amp; EMI Tracking
                  </p>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    5 Loan Categories
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {["Personal", "Home", "Auto", "Education", "Business"].map(
                    (loanType) => (
                      <span
                        key={loanType}
                        className="rounded-lg border border-(--border) bg-(--surface) px-2.5 py-1 text-[11px] font-semibold text-(--text-primary)"
                      >
                        {loanType}
                      </span>
                    ),
                  )}
                </div>
                <div className="space-y-2 pt-1">
                  {[
                    "Customer submits application -> Staff Under Review",
                    "Admin approves -> Atomic disbursement to account",
                    "Online EMI repayments with live balance updates",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-xs text-(--text-secondary)"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#635BFF] dark:text-[#8B83FF] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
