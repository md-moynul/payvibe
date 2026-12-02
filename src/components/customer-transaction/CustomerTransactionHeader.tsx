"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ChevronRight,
  ArrowLeftRight,
} from "lucide-react";

interface ICustomerTransactionHeaderProps {
  isRestricted?: boolean;
}

export default function CustomerTransactionHeader({
  isRestricted = false,
}: ICustomerTransactionHeaderProps) {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-(--border)">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-(--text-muted)">
          <Link
            href="/dashboard/customer"
            className="hover:text-(--primary) transition-colors"
          >
            Dashboard
          </Link>
          <ChevronRight className="h-3 w-3 text-(--text-muted)/60" />
          <span>Banking</span>
          <ChevronRight className="h-3 w-3 text-(--text-muted)/60" />
          <span className="text-(--text-primary)">Transactions</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-(--text-primary)">
            Transactions &amp; Transfers
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-(--primary-soft) text-(--primary) px-2.5 py-0.5 text-[11px] font-semibold">
            <ArrowLeftRight className="h-3 w-3" />
            Live Ledger
          </span>
        </div>

        <p className="text-xs sm:text-sm text-(--text-secondary)">
          Search, filter, and inspect receipts for all your banking and payment activity.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isRestricted}
          aria-disabled={isRestricted}
          onClick={() => {
            if (!isRestricted) router.push("/dashboard/customer/transfers");
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl bg-(--primary) text-white px-3 py-2 text-xs font-semibold shadow-xs transition-all focus:outline-none focus:ring-2 focus:border-(--primary)/40 ${
            isRestricted
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-(--primary-hover) cursor-pointer"
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          <span>Send Money</span>
        </button>

        <button
          type="button"
          disabled={isRestricted}
          aria-disabled={isRestricted}
          onClick={() => {
            if (!isRestricted) {
              router.push("/dashboard/customer/deposits-withdrawals/deposits");
            }
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-3 py-2 text-xs font-semibold transition-all shadow-xs ${
            isRestricted
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-(--surface-secondary) cursor-pointer"
          }`}
        >
          <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Deposit</span>
        </button>

        <button
          type="button"
          disabled={isRestricted}
          aria-disabled={isRestricted}
          onClick={() => {
            if (!isRestricted) {
              router.push(
                "/dashboard/customer/deposits-withdrawals/withdrawals",
              );
            }
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-3 py-2 text-xs font-semibold transition-all shadow-xs ${
            isRestricted
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-(--surface-secondary) cursor-pointer"
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <span>Withdraw</span>
        </button>

        <button
          type="button"
          onClick={() => router.push("/dashboard/customer/account")}
          className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--surface-secondary) px-3 py-2 text-xs font-medium transition-all cursor-pointer shadow-xs"
        >
          <Wallet className="h-3.5 w-3.5" />
          <span>Accounts</span>
        </button>
      </div>
    </div>
  );
}
