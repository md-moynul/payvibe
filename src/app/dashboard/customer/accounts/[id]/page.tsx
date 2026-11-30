"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  Copy,
  Check,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  AlertCircle,
  Building2,
  Calendar,
  ShieldCheck,
  Lock,
  Wallet,
  Landmark,
  Layers,
} from "lucide-react";
import { useGetAccountByIdQuery } from "@/redux/features/account/account.api";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import CustomerAccountTransactions from "@/components/customer-account/CustomerAccountTransactions";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import type { IAccount } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";

export default function CustomerAccountDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const routeId = params?.id ?? "";

  const {
    data: accountData,
    isLoading: accountLoading,
    isError: accountError,
    refetch: refetchAccount,
  } = useGetAccountByIdQuery(routeId, {
    skip: !routeId,
  });

  const {
    data: transactionsData,
    isLoading: transactionsLoading,
  } = useGetTransactionsQuery({ limit: 50 });

  const account: IAccount | undefined = accountData?.data;

  const transactions = useMemo<ITransaction[]>(
    () => (transactionsData?.data as ITransaction[] | undefined) ?? [],
    [transactionsData],
  );

  const [copied, setCopied] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(null);

  const handleCopy = () => {
    if (account?.accountNumber) {
      navigator.clipboard.writeText(account.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "Frozen":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Frozen
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {status}
          </span>
        );
    }
  };

  if (accountLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-[var(--surface-secondary)]" />
        <div className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
        <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  if (accountError || !account) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center space-y-4">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Account Not Found or Access Denied
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-md mx-auto">
              We couldn&apos;t retrieve the requested bank account. It may belong to another user or no longer exist.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/customer/account")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-secondary)] transition-all cursor-pointer shadow-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Accounts</span>
            </button>
            <button
              type="button"
              onClick={() => refetchAccount()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white px-4 py-2 text-xs font-semibold hover:bg-[var(--primary-hover)] transition-all cursor-pointer shadow-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* 1. Header & Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[var(--border)]">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/dashboard/customer/account")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-xs mt-0.5 sm:mt-0"
            title="Back to accounts"
            aria-label="Back to accounts"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <Link
                href="/dashboard/customer"
                className="hover:text-[var(--primary)] transition-colors"
              >
                Dashboard
              </Link>
              <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
              <Link
                href="/dashboard/customer/account"
                className="hover:text-[var(--primary)] transition-colors"
              >
                My Accounts
              </Link>
              <ChevronRight className="h-3 w-3 text-[var(--text-muted)]/60" />
              <span className="font-mono text-[var(--text-primary)]">
                {account.accountNumber}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {account.accountType || "Bank Account"} Details
              </h1>
              {getStatusBadge(account.status)}
            </div>

            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Account No: <span className="font-mono font-bold text-[var(--text-primary)]">{account.accountNumber}</span> • Base Currency: {account.currency || "BDT"}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/dashboard/customer/transfers")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] px-3 py-2 text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Money</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push("/dashboard/customer/deposits-withdrawals/deposits")
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Deposit</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push("/dashboard/customer/deposits-withdrawals/withdrawals")
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] px-3 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Withdraw</span>
          </button>
        </div>
      </div>

      {/* 2. Key Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Available Liquidity */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Available Liquidity
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            ৳{Number(account.balance ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Enforced minimum buffer: <span className="font-semibold text-[var(--text-primary)]">৳{Number(account.minBalance ?? 0).toLocaleString("en-BD")}</span>
          </p>
        </div>

        {/* Account Classification */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Account Structure
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Landmark className="h-4 w-4" />
            </div>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {account.accountType || "Savings Account"}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Ledger status: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{account.status}</span> • Currency: {account.currency || "BDT"}
          </p>
        </div>

        {/* Transaction Limits */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Transfer Quota
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            ৳{Number(account.dailyLimit ?? 0).toLocaleString("en-BD")} <span className="text-xs font-normal text-[var(--text-muted)]">/day</span>
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Max single transfer: <span className="font-semibold text-[var(--text-primary)]">৳{Number(account.maxSingleTransaction ?? 0).toLocaleString("en-BD")}</span>
          </p>
        </div>
      </div>

      {/* 3. Account Specifications Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Official Ledger Specifications
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Banking parameters and institutional credentials
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/60 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-all cursor-pointer w-fit"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>Copy Account #</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Account Number
            </span>
            <p className="font-mono text-sm font-bold text-[var(--text-primary)] select-all">
              {account.accountNumber}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Account Type
            </span>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{account.accountType || "Savings Account"}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Base Currency
            </span>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {account.currency || "BDT"} (৳) • Bangladeshi Taka
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/30 p-3.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Registered Date
            </span>
            <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>
                {account.createdAt
                  ? new Date(account.createdAt).toLocaleDateString("en-BD", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Active Ledger"}
              </span>
            </div>
          </div>
        </div>

        {/* Regulatory & Institutional Protection Callout */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-4 py-3 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium text-[var(--text-primary)]">
              Protected by 256-Bit SSL Encryption, MFA Verification, &amp; FDIC-Insured Custody
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5" />
            <span>PayVibe Central Security System</span>
          </div>
        </div>
      </div>

      {/* 4. Live Account Transactions Ledger */}
      <CustomerAccountTransactions
        account={account}
        transactions={transactions}
        isLoading={transactionsLoading}
        onViewReceipt={setSelectedReceipt}
      />

      {/* Transaction Receipt Modal */}
      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
