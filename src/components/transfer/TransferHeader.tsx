"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Send, ShieldCheck, ChevronRight } from "lucide-react";

interface ITransferHeaderProps {
  onBack: () => void;
}

export default function TransferHeader({ onBack }: ITransferHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-(--border)">
      <div className="flex items-start sm:items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:border-(--primary)/40 mt-0.5 sm:mt-0"
          aria-label="Back to transactions"
          title="Back to transactions"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-(--text-muted)">
            <Link
              href="/dashboard/customer"
              className="hover:text-(--primary) transition-colors"
            >
              Dashboard
            </Link>
            <ChevronRight className="h-3 w-3 text-(--text-muted)/60" />
            <span>Payments & Transfers</span>
            <ChevronRight className="h-3 w-3 text-(--text-muted)/60" />
            <span className="text-(--text-primary)">Send Money</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-(--text-primary) flex items-center gap-2">
            <span>Fund Transfer</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-(--primary-soft) text-(--primary) px-2.5 py-0.5 text-[11px] font-semibold">
              <Send className="h-3 w-3" />
              Instant
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-(--text-secondary)">
            Transfer money to another PayVibe account holder with instant settlement and bank-grade encryption.
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-(--border) bg-(--surface-secondary) text-xs text-(--text-muted)">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span className="font-medium text-(--text-secondary)">256-Bit SSL Protected</span>
      </div>
    </div>
  );
}
