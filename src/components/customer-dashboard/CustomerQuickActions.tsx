"use client";

import React from "react";
import Link from "next/link";
import {
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  ArrowRight,
  ReceiptText,
} from "lucide-react";

interface IQuickAction {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  badgeText: string;
}

const QUICK_ACTIONS: IQuickAction[] = [
  {
    title: "Transfer Funds",
    description: "Send money instantly to internal PayVibe or external accounts.",
    href: "/dashboard/customer/transfers",
    icon: Send,
    accentColor: "text-[var(--primary)] bg-[var(--primary-soft)] border-[var(--primary)]/20",
    badgeText: "Instant Transfer",
  },
  {
    title: "Deposit Money",
    description: "Deposit funds into your depository checking or savings accounts.",
    href: "/dashboard/customer/deposits-withdrawals/deposits",
    icon: ArrowDownLeft,
    accentColor: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    badgeText: "Inflow",
  },
  {
    title: "Withdraw Funds",
    description: "Request withdrawal payouts to verified payment accounts.",
    href: "/dashboard/customer/deposits-withdrawals/withdrawals",
    icon: ArrowUpRight,
    accentColor: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    badgeText: "Cash Payout",
  },
  {
    title: "Loans & Credit",
    description: "Submit new loan applications or review installment schedules.",
    href: "/dashboard/customer/loans",
    icon: Landmark,
    accentColor: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    badgeText: "Credit Facility",
  },
];

export default function CustomerQuickActions() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Quick Actions
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Direct shortcuts to daily banking workflows
          </p>
        </div>
        <Link
          href="/dashboard/customer/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
        >
          <ReceiptText className="h-3.5 w-3.5" />
          <span>Full History</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.title}
              href={action.href}
              className="group relative flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/40"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${action.accentColor} transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {action.badgeText}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                    {action.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--primary)]">
                <span>Proceed</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
