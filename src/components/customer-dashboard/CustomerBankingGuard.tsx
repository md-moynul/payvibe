"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import CustomerAccessStatusCard from "@/components/customer-dashboard/CustomerAccessStatusCard";
import { useGetMyProfileQuery } from "@/redux/features/customer/customer.api";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import type { IAccount } from "@/types/account.type";

interface ICustomerBankingGuardProps {
  children: React.ReactNode;
  requireActiveAccount?: boolean;
}

export default function CustomerBankingGuard({
  children,
  requireActiveAccount = true,
}: ICustomerBankingGuardProps) {
  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileError,
  } = useGetMyProfileQuery();
  const {
    data: accountsData,
    isLoading: accountsLoading,
    isError: accountsError,
  } = useGetAccountsQuery();

  if (profileLoading || accountsLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div className="h-44 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
        <div className="h-32 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
      </div>
    );
  }

  if (profileError || accountsError) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-(--error)/30 bg-(--surface) p-8 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--error)/10 text-(--error)">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-(--text-primary)">
            Unable to Verify Banking Access
          </h2>
          <p className="text-xs text-(--text-secondary) max-w-md">
            We could not verify your KYC and account eligibility right now. Please refresh the page or try again shortly.
          </p>
        </div>
      </div>
    );
  }

  const profile = profileData?.data;
  const kycStatus = profile?.kycStatus ?? "Pending";
  const isKycVerified = Boolean(profile?.kycVerified);
  const profileStatus = String(profile?.status ?? "Active")
    .trim()
    .toLowerCase();
  const accounts = (accountsData?.data as IAccount[] | undefined) ?? [];

  if (
    profile?.isActive === false ||
    ["inactive", "suspended", "blocked"].includes(profileStatus)
  ) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-(--error)/30 bg-(--error)/5 p-5"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 text-(--error)" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-(--text-primary)">
              Banking Access Restricted
            </h2>
            <p className="text-xs text-(--text-secondary)">
              Your customer profile is currently restricted. Please contact
              support for assistance.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isKycVerified) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <CustomerAccessStatusCard
          mode={kycStatus === "Rejected" ? "kyc-rejected" : "kyc-pending"}
          kycStatus={kycStatus}
          kycRejectionReason={profile?.kycRejectionReason}
        />
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <CustomerAccessStatusCard mode="no-account" />
      </div>
    );
  }

  if (requireActiveAccount && !accounts.some((acc) => acc.status === "Active")) {
    const primaryAccount = accounts[0];
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <CustomerAccessStatusCard
          mode="account-restricted"
          accountNumber={primaryAccount?.accountNumber}
          accountStatus={primaryAccount?.status}
          statusReason={primaryAccount?.statusReason}
          ctaHref={
            primaryAccount?.id
              ? `/dashboard/customer/accounts/${primaryAccount.id}`
              : "/dashboard/customer/account"
          }
          ctaLabel="View Account Details"
        />
      </div>
    );
  }

  return <>{children}</>;
}
