"use client";

import React from "react";
import Link from "next/link";
import { Chip } from "@heroui/react";
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  Landmark,
  ArrowRight,
  Lock,
  CheckCircle2,
} from "lucide-react";
import type { TKycStatus } from "@/types/customer.type";

interface ICustomerAccessStatusCardProps {
  mode: "kyc-pending" | "kyc-rejected" | "no-account" | "account-restricted";
  kycStatus?: TKycStatus;
  kycRejectionReason?: string;
  accountNumber?: string;
  accountStatus?: string;
  statusReason?: string;
  ctaHref?: string;
  ctaLabel?: string;
}

export default function CustomerAccessStatusCard({
  mode,
  kycRejectionReason,
  accountNumber,
  accountStatus,
  statusReason,
  ctaHref = "/dashboard/customer/account",
  ctaLabel,
}: ICustomerAccessStatusCardProps) {
  if (mode === "account-restricted") {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Lock className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-(--text-primary)">
                  Account Restricted ({accountStatus || "Frozen"})
                </h2>
                <Chip
                  size="sm"
                  variant="soft"
                  color="warning"
                  className="text-[11px] font-semibold"
                >
                  {accountStatus || "Frozen"}
                </Chip>
              </div>
              <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
                {accountNumber
                  ? `Account ${accountNumber} is currently ${String(accountStatus || "Frozen").toLowerCase()}. `
                  : "Your bank account is currently restricted. "}
                Money transfers, deposits, withdrawals, and new loan applications are disabled until the restriction is lifted by an administrator.
              </p>
              {statusReason && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 pt-0.5">
                  Reason: {statusReason}
                </p>
              )}
            </div>
          </div>

          <Link
            href={ctaHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-(--surface) px-3.5 py-2 text-xs font-semibold text-(--text-primary) hover:bg-(--surface-secondary) transition-colors"
          >
            <span>{ctaLabel || "Account Details"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (mode === "no-account") {
    return (
      <div className="rounded-2xl border border-(--border) bg-(--surface) p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-(--primary-soft) text-(--primary)">
              <Landmark className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Chip
                  size="sm"
                  variant="soft"
                  color="success"
                  className="text-[11px] font-semibold"
                >
                  KYC Approved
                </Chip>
                <Chip
                  size="sm"
                  variant="soft"
                  color="accent"
                  className="text-[11px] font-semibold"
                >
                  No Bank Account Linked
                </Chip>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-(--text-primary)">
                Open Your First Bank Account
              </h2>
              <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
                Your identity verification is complete, but no bank account is currently linked to your profile. Once PayVibe banking staff or an administrator opens your depository account, your live balances, transfers, deposits, withdrawals, and loan services will unlock automatically.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-2 rounded-xl bg-(--primary) hover:bg-(--primary-hover) px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all"
            >
              <span>{ctaLabel || "View Account Status"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isRejected = mode === "kyc-rejected";

  return (
    <div
      className={`rounded-2xl border bg-(--surface) p-6 sm:p-8 shadow-xs ${
        isRejected ? "border-red-500/30" : "border-(--primary)/25"
      }`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4 max-w-2xl">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              isRejected
                ? "bg-red-500/10 text-red-600 dark:text-red-400"
                : "bg-(--primary-soft) text-(--primary)"
            }`}
          >
            {isRejected ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <ShieldCheck className="h-6 w-6" />
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip
                size="sm"
                variant="soft"
                color={isRejected ? "danger" : "warning"}
                className="text-[11px] font-semibold"
              >
                {isRejected ? "Verification Rejected" : "Pending Verification"}
              </Chip>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-(--text-muted)">
                <Clock className="h-3.5 w-3.5" />
                <span>Banking Access Locked</span>
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-(--text-primary)">
              {isRejected
                ? "KYC Verification Required"
                : "Complete Your KYC Verification"}
            </h2>

            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {isRejected
                ? "Your KYC verification was not approved. Banking services—including account opening, balances, transfers, deposits, withdrawals, and loans—remain unavailable until your KYC is approved by an administrator."
                : "Your account is registered, and your KYC verification is currently pending review. Banking services—including account balances, money transfers, deposits, withdrawals, and loan applications—become available after verification."}
            </p>

            {isRejected && kycRejectionReason && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
                <span className="font-semibold">Admin Review Note: </span>
                <span>{kycRejectionReason}</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-4 space-y-2.5 lg:w-72 shrink-0">
          <p className="text-xs font-bold uppercase tracking-wider text-(--text-muted)">
            Activation Steps
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>1. Customer Profile Registered</span>
            </div>
            <div
              className={`flex items-center gap-2 font-medium ${
                isRejected
                  ? "text-red-600 dark:text-red-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                2. Admin KYC Review ({isRejected ? "Rejected" : "Pending"})
              </span>
            </div>
            <div className="flex items-center gap-2 text-(--text-muted)">
              <Landmark className="h-4 w-4 shrink-0" />
              <span>3. Bank Account Activation</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
