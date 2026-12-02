"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, RotateCcw, Landmark, ShieldCheck } from "lucide-react";
import CustomerAccountHeader from "@/components/customer-account/CustomerAccountHeader";
import CustomerAccountSummaryCards from "@/components/customer-account/CustomerAccountSummaryCards";
import CustomerAccountCard from "@/components/customer-account/CustomerAccountCard";
import CustomerAccountLimitsBreakdown from "@/components/customer-account/CustomerAccountLimitsBreakdown";
import CustomerAccountTransactions from "@/components/customer-account/CustomerAccountTransactions";
import CustomerAccountSkeleton from "@/components/customer-account/CustomerAccountSkeleton";
import CustomerProfileSummaryCard from "@/components/customer-account/CustomerProfileSummaryCard";
import CustomerAccessStatusCard from "@/components/customer-dashboard/CustomerAccessStatusCard";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import { useGetMyProfileQuery } from "@/redux/features/customer/customer.api";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import type { IAccount } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";

export default function CustomerAccountPage() {
  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
  } = useGetMyProfileQuery();
  const {
    data: accountsData,
    isLoading: accountsLoading,
    isError: accountsError,
    refetch: refetchAccounts,
  } = useGetAccountsQuery();

  const {
    data: transactionsData,
    isLoading: transactionsLoading,
  } = useGetTransactionsQuery({ limit: 50 });

  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(null);

  const accounts = useMemo<IAccount[]>(
    () => (accountsData?.data as IAccount[] | undefined) ?? [],
    [accountsData],
  );

  const transactions = useMemo<ITransaction[]>(
    () => (transactionsData?.data as ITransaction[] | undefined) ?? [],
    [transactionsData],
  );

  const activeAccount = useMemo(() => {
    if (selectedAccountId) {
      const found = accounts.find((acc) => acc.id === selectedAccountId);
      if (found) return found;
    }
    return accounts[0] ?? null;
  }, [accounts, selectedAccountId]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + Number(acc.balance ?? 0), 0),
    [accounts],
  );

  const profile =
    profileData?.success === true ? profileData.data : undefined;
  const isKycVerified = Boolean(profile?.kycVerified);
  const kycStatus = profile?.kycStatus;

  const profileErrorState = (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center space-y-3">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
        <AlertCircle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-bold text-(--text-primary)">
          Unable to Load Customer Profile
        </h2>
        <p className="text-xs text-(--text-secondary) max-w-md mx-auto">
          We could not verify your profile or KYC status. Please retry before
          continuing.
        </p>
      </div>
      <button
        type="button"
        onClick={() => refetchProfile()}
        className="inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-4 py-2 text-xs font-semibold hover:bg-(--surface-secondary) transition-all cursor-pointer shadow-xs"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Retry</span>
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* 1. Header & Quick Actions */}
      <CustomerAccountHeader
        totalAccounts={accounts.length}
        hasActiveAccount={Boolean(activeAccount)}
      />

      {/* 2. Loading State */}
      {profileLoading ? (
        <CustomerAccountSkeleton />
      ) : profileError || !profile ? (
        profileErrorState
      ) : accountsLoading ? (
        <CustomerAccountSkeleton />
      ) : accountsError ? (
        /* Error Alert */
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center space-y-3">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-(--text-primary)">
              Failed to Load Bank Accounts
            </h2>
            <p className="text-xs text-(--text-secondary) max-w-md mx-auto">
              Unable to retrieve your bank account portfolio. Please verify your connection or retry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetchAccounts()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-4 py-2 text-xs font-semibold hover:bg-(--surface-secondary) transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : !isKycVerified && kycStatus === "Rejected" ? (
        <CustomerAccessStatusCard
          mode="kyc-rejected"
          kycStatus="Rejected"
          kycRejectionReason={profile?.kycRejectionReason}
        />
      ) : !isKycVerified && kycStatus === "Pending" ? (
        <CustomerAccessStatusCard
          mode="kyc-pending"
          kycStatus="Pending"
          kycRejectionReason={profile?.kycRejectionReason}
        />
      ) : !isKycVerified ? (
        profileErrorState
      ) : accounts.length === 0 || !activeAccount ? (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-12 text-center space-y-4">
          <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-(--primary-soft) text-(--primary)">
            <Landmark className="h-7 w-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-(--text-primary)">
              No Bank Account Linked Yet
            </h2>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              Once your account verification and KYC review are complete, PayVibe banking administrators will activate your checking and savings depository accounts.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-xs text-(--text-muted) pt-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>FDIC-Insured &amp; Regulatory Compliant</span>
          </div>
        </div>
      ) : (
        /* Loaded Content */
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <CustomerAccountSummaryCards
            accounts={accounts}
            activeAccount={activeAccount}
            totalBalance={totalBalance}
          />

          {/* Account Portfolio Cards Grid (Checking, Savings, Business) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-(--text-primary)">
                  Account Portfolio
                </h2>
                <p className="text-xs text-(--text-secondary)">
                  Select an account card to inspect live specifications, rules, and transaction history.
                </p>
              </div>
              <span className="text-xs font-medium text-(--text-muted)">
                {accounts.length} {accounts.length === 1 ? "Card" : "Cards"} Available
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {accounts.map((acc) => (
                <CustomerAccountCard
                  key={acc.id}
                  account={acc}
                  isSelected={acc.id === activeAccount.id}
                  onSelect={setSelectedAccountId}
                />
              ))}
            </div>
          </div>

          {/* Account Details & Limits Breakdown */}
          <CustomerAccountLimitsBreakdown account={activeAccount} />

          {/* Customer Profile & Security Overview */}
          <CustomerProfileSummaryCard activeAccount={activeAccount} />

          {/* Account-Specific Recent Transactions */}
          <CustomerAccountTransactions
            account={activeAccount}
            transactions={transactions}
            isLoading={transactionsLoading}
            onViewReceipt={setSelectedReceipt}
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
