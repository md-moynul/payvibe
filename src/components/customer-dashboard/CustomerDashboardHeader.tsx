"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Send, Calendar, ArrowRight } from "lucide-react";
import { useAppSelector } from "@/redux/hook";
import { selectCurrentUser } from "@/redux/features/auth";

interface ICustomerDashboardHeaderProps {
  canTransfer?: boolean;
}

export default function CustomerDashboardHeader({
  canTransfer = true,
}: ICustomerDashboardHeaderProps) {
  const user = useAppSelector(selectCurrentUser);

  const [currentDateStr] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
    return "";
  });

  const displayName = user?.name || user?.email?.split("@")[0] || "Customer";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-(--border)">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-(--text-muted)">
          <Calendar className="h-3.5 w-3.5 text-(--primary)" />
          <span>{currentDateStr || "Today"}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-(--text-primary)">
          Welcome back, <span className="text-(--primary)">{displayName}</span> 👋
        </h1>
        <p className="text-xs sm:text-sm text-(--text-secondary)">
          Here is a summary of your financial portfolio, recent transactions, and accounts.
        </p>
      </div>

      {canTransfer && (
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/dashboard/customer/transfers"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-(--primary) hover:bg-(--primary-hover) text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:border-(--primary)/40 active:scale-98"
          >
            <Send className="h-4 w-4" />
            <span>Transfer Funds</span>
            <ArrowRight className="h-3.5 w-3.5 opacity-80" />
          </Link>
        </div>
      )}
    </div>
  );
}
