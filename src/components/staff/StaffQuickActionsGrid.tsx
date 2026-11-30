"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent } from "@heroui/react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Landmark,
  Users,
  Wallet,
  ArrowRight,
} from "lucide-react";

const STAFF_MODULES = [
  {
    title: "Deposit & Withdrawals",
    description: "Verify and approve or reject customer funding requests.",
    href: "/dashboard/staff/requests",
    cta: "Review Requests",
    icon: ArrowUpDown,
    iconBoxClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    primary: true,
  },
  {
    title: "Loan Assistance",
    description: "Review applications, add internal notes, and forward to Admin.",
    href: "/dashboard/staff/loans",
    cta: "Review Loans",
    icon: Landmark,
    iconBoxClass: "bg-[var(--primary-soft)] text-[var(--primary)]",
    primary: false,
  },
  {
    title: "Transactions",
    description: "Search ledger records, view receipts, and flag suspicious activity.",
    href: "/dashboard/staff/transactions",
    cta: "Monitor Ledger",
    icon: ArrowLeftRight,
    iconBoxClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    primary: false,
  },
  {
    title: "Customer Directory",
    description: "Register customers, verify KYC details, and inspect profiles.",
    href: "/dashboard/staff/customers",
    cta: "Manage Customers",
    icon: Users,
    iconBoxClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    primary: false,
  },
  {
    title: "Bank Accounts",
    description: "Open customer bank accounts and inspect limits or balances.",
    href: "/dashboard/staff/accounts",
    cta: "View Accounts",
    icon: Wallet,
    iconBoxClass: "bg-[var(--primary-soft)] text-[var(--primary)]",
    primary: false,
  },
];

export default function StaffQuickActionsGrid() {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {STAFF_MODULES.map((mod) => {
        const Icon = mod.icon;
        return (
          <Card
            key={mod.href}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs transition-all hover:border-[var(--brand-primary-light)] hover:shadow-md"
          >
            <CardContent className="flex h-full flex-col justify-between gap-4 p-0">
              <div className="space-y-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${mod.iconBoxClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {mod.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {mod.description}
                </p>
              </div>
              <Button
                size="sm"
                variant={mod.primary ? "primary" : "outline"}
                onPress={() => router.push(mod.href)}
                className={`w-full justify-between gap-1.5 rounded-xl font-semibold text-xs h-9 cursor-pointer ${
                  mod.primary
                    ? "bg-[#635BFF] hover:bg-[#4F46E5] !text-white shadow-xs"
                    : "border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--brand-primary-light)] hover:bg-[var(--surface-secondary)]"
                }`}
              >
                <span className={mod.primary ? "text-white" : ""}>{mod.cta}</span>
                <ArrowRight
                  className={`h-3.5 w-3.5 ${mod.primary ? "text-white" : ""}`}
                  aria-hidden="true"
                />
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
