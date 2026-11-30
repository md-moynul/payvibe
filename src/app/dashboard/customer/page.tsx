"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Chip } from "@heroui/react";
import { CreditCard, ExternalLink, ShieldAlert } from "lucide-react";
import CustomerDashboardHeader from "@/components/customer-dashboard/CustomerDashboardHeader";
import CustomerDashboardStats from "@/components/customer-dashboard/CustomerDashboardStats";
import CustomerQuickActions from "@/components/customer-dashboard/CustomerQuickActions";
import CustomerAccountSwitcher from "@/components/account/CustomerAccountSwitcher";
import CustomerRecentActivity from "@/components/customer-dashboard/CustomerRecentActivity";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import { useGetLoansQuery } from "@/redux/features/loan/loan.api";
import type { IAccount } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";
import type { ILoan } from "@/types/loan.type";

export default function CustomerDashboardPage() {
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(null);

  const { data: accountsData, isLoading: accountsLoading, isError: accountsError } =
    useGetAccountsQuery();
  const { data: txnsData, isLoading: txnsLoading } = useGetTransactionsQuery({
    page: 1,
    limit: 20,
  });
  const { data: loansData, isLoading: loansLoading } = useGetLoansQuery();

  const accounts = useMemo<IAccount[]>(
    () => (accountsData?.data as IAccount[] | undefined) ?? [],
    [accountsData],
  );
  const transactions = useMemo<ITransaction[]>(
    () => txnsData?.data ?? [],
    [txnsData],
  );
  const loans = useMemo<ILoan[]>(() => loansData?.data ?? [], [loansData]);

  const activeAccount = useMemo(
    () => accounts.find((acc) => acc.id === selectedAccountId) ?? accounts[0],
    [accounts, selectedAccountId],
  );

  const allAccountsTotalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + Number(acc.balance ?? 0), 0),
    [accounts],
  );

  const totalDeposits = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "Deposit" && t.status !== "Failed")
        .reduce((sum, t) => sum + Number(t.amount ?? 0), 0),
    [transactions],
  );

  const totalWithdrawals = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "Withdrawal" && t.status !== "Failed")
        .reduce((sum, t) => sum + Number(t.amount ?? 0), 0),
    [transactions],
  );

  const activeLoans = useMemo(
    () => loans.filter((l) => l.status === "Active" || l.status === "Approved"),
    [loans],
  );

  const remainingLoanBalance = useMemo(
    () =>
      activeLoans.reduce(
        (sum, l) => sum + Number(l.remainingBalance ?? l.requestedAmount ?? 0),
        0,
      ),
    [activeLoans],
  );

  const isLoading = accountsLoading || txnsLoading || loansLoading;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* 1. Header & Greeting */}
      <CustomerDashboardHeader />

      {/* 2. Loading Skeleton State */}
      {isLoading ? (
        <div className="space-y-6">
          {/* Stats Skeletons */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] animate-pulse"
              />
            ))}
          </div>

          {/* Quick Actions Skeletons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] animate-pulse"
              />
            ))}
          </div>

          {/* Table Skeletons */}
          <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] animate-pulse" />
        </div>
      ) : accountsError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--error)]/30 bg-[var(--surface)] p-8 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--error)]/10 text-[var(--error)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Unable to Load Account Portfolio
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md">
            We experienced an issue retrieving your banking balances. Please refresh the page or contact customer support if the problem persists.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Account Overview Banner */}
          {activeAccount && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-xs shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[var(--text-secondary)]">Active Account:</span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    {activeAccount.accountNumber}
                  </span>
                  <span className="text-[var(--text-muted)]">• {activeAccount.accountType || "Savings"}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Chip
                  size="sm"
                  variant="soft"
                  color={activeAccount.status === "Active" ? "success" : "warning"}
                  className="text-[10px] h-5"
                >
                  {activeAccount.status}
                </Chip>
                <Link
                  href={`/dashboard/customer/accounts/${activeAccount.id}`}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
                >
                  <span>Details</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}

          {/* Account Switcher (Rendered if customer has 2+ accounts) */}
          <CustomerAccountSwitcher
            accounts={accounts}
            selectedAccountId={activeAccount?.id ?? ""}
            onSelectAccount={setSelectedAccountId}
          />

          {/* 3. Financial Overview Summary Cards */}
          <CustomerDashboardStats
            balance={activeAccount?.balance ?? 0}
            allAccountsTotalBalance={allAccountsTotalBalance}
            hasMultipleAccounts={accounts.length > 1}
            totalDeposits={totalDeposits}
            totalWithdrawals={totalWithdrawals}
            activeLoansCount={activeLoans.length}
            remainingLoanBalance={remainingLoanBalance}
          />

          {/* 4. Quick Action Workflows */}
          <CustomerQuickActions />

          {/* 5. Recent Activity Ledger & Credit Line Summary */}
          <CustomerRecentActivity
            transactions={transactions}
            loans={loans}
            onViewReceipt={(txn) => setSelectedReceipt(txn)}
          />
        </div>
      )}

      {/* Transaction Receipt Modal */}
      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
