"use client";

import React from "react";
import Link from "next/link";
import { Card } from "@heroui/react";
import {
  Layers,
  Activity,
  UserCheck,
  CreditCard,
  ArrowRight,
  ShieldCheck,
  Landmark,
  ArrowDownUp,
} from "lucide-react";

interface IAdminQuickHubProps {
  totalAccounts: number;
  savingsCount: number;
  currentCount: number;
  businessCount: number;
}

export default function AdminQuickHub({
  totalAccounts,
  savingsCount,
  currentCount,
  businessCount,
}: IAdminQuickHubProps) {
  const savingsPct = totalAccounts ? Math.round((savingsCount / totalAccounts) * 100) : 0;
  const currentPct = totalAccounts ? Math.round((currentCount / totalAccounts) * 100) : 0;
  const businessPct = totalAccounts ? Math.round((businessCount / totalAccounts) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* 1. Account Types Distribution */}
      <Card className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-blue-500/10 p-1.5 text-blue-600 dark:text-blue-400">
              <Layers className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              Account Distribution
            </h2>
          </div>
          <span className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
            {totalAccounts} Total
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {/* Savings */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Savings Accounts
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {savingsCount}{" "}
                <span className="text-muted-foreground font-normal">
                  ({savingsPct}%)
                </span>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${totalAccounts ? (savingsCount / totalAccounts) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Current */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Current Accounts
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {currentCount}{" "}
                <span className="text-muted-foreground font-normal">
                  ({currentPct}%)
                </span>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${totalAccounts ? (currentCount / totalAccounts) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Business */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-purple-500" />
                Business Accounts
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {businessCount}{" "}
                <span className="text-muted-foreground font-normal">
                  ({businessPct}%)
                </span>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${totalAccounts ? (businessCount / totalAccounts) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Quick Admin Hub Navigation */}
      <Card className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-indigo-500/10 p-1.5 text-indigo-600 dark:text-indigo-400">
            <Activity className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-foreground">
            Administrative Hub
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Quick access to operational management modules
        </p>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <Link
            href="/dashboard/admin/customers"
            className="group flex items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-sm font-medium transition hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400 transition-colors group-hover:bg-blue-500/20">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Customer Registry
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Verify KYC &amp; customer profiles
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>

          <Link
            href="/dashboard/admin/accounts"
            className="group flex items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-sm font-medium transition hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400 transition-colors group-hover:bg-emerald-500/20">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Account Ledger
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Balances, freeze &amp; status
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>

          <Link
            href="/dashboard/admin/loans"
            className="group flex items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-sm font-medium transition hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400 transition-colors group-hover:bg-amber-500/20">
                <Landmark className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Loan Approvals
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Final approval &amp; disbursement
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>

          <Link
            href="/dashboard/admin/requests"
            className="group flex items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-sm font-medium transition hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-purple-500/10 p-2 text-purple-600 dark:text-purple-400 transition-colors group-hover:bg-purple-500/20">
                <ArrowDownUp className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Funding Requests
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Deposit &amp; withdrawal oversight
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>

          <Link
            href="/dashboard/admin/staff"
            className="group flex items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-sm font-medium transition hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400 transition-colors group-hover:bg-blue-500/20">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Staff Management
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Operator credentials &amp; roles
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
          </Link>
        </div>
      </Card>

      {/* 3. Live System Operational Health Card */}
      <Card className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Security &amp; Compliance
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Protected
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          PayVibe operates with strict role-based access control (RBAC). Bank staff and administrators maintain full auditability over account freezes and limit alterations.
        </p>
        <div className="space-y-2 pt-2 border-t border-border/60 text-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Database Connection</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live &amp; Connected
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>RBAC Verification</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Enforced (Server-Side)
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Audit Logging</span>
            <span className="font-semibold text-foreground">
              Active Ledger
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
