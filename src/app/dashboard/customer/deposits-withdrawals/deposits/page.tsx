"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { ShieldAlert } from "lucide-react";
import DepositHeader from "@/components/deposit/DepositHeader";
import CustomerBankingGuard from "@/components/customer-dashboard/CustomerBankingGuard";
import DepositForm from "@/components/deposit/DepositForm";
import DepositAccountSummary from "@/components/deposit/DepositAccountSummary";
import RecentDepositsCard from "@/components/deposit/RecentDepositsCard";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import {
  useCreateRequestMutation,
  useGetRequestsQuery,
} from "@/redux/features/request/request.api";
import type { IAccount } from "@/types/account.type";

export default function DepositPage() {
  const router = useRouter();
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [channel, setChannel] = useState("Cash Branch Deposit");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    data: accountsData,
    isLoading: accountsLoading,
    refetch: refetchAccounts,
  } = useGetAccountsQuery();

  const accounts = useMemo<IAccount[]>(
    () => (accountsData?.data as IAccount[] | undefined) ?? [],
    [accountsData],
  );

  const [createRequest, { isLoading: isSubmitting }] =
    useCreateRequestMutation();

  const {
    data: requestsData,
    isLoading: requestsLoading,
    refetch: refetchRequests,
  } = useGetRequestsQuery();

  const recentDeposits = useMemo(() => {
    const list = requestsData?.data ?? [];
    return list.filter((r) => r.type === "Deposit").slice(0, 5);
  }, [requestsData]);

  const activeAccountId = selectedAccountId || accounts[0]?.id || "";

  const selectedAccount = useMemo(
    () => accounts.find((acc) => acc.id === activeAccountId) ?? accounts[0],
    [accounts, activeAccountId],
  );

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);

    if (!selectedAccount) {
      setErrorMessage("No destination account selected.");
      return;
    }

    if (selectedAccount.status !== "Active") {
      setErrorMessage("The selected account is not active. Only Active accounts can accept deposit requests.");
      return;
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMessage("Please enter a valid deposit amount.");
      return;
    }

    if (numericAmount < 100) {
      setErrorMessage("Minimum deposit amount is ৳100.00.");
      return;
    }

    const finalDescription = description.trim()
      ? `[${channel}] ${description.trim()}`
      : `[${channel}] Deposit request`;

    try {
      const res = await createRequest({
        accountId: selectedAccount.id,
        type: "Deposit",
        amount: numericAmount,
        description: finalDescription,
      }).unwrap();

      toast.success(res.message || "Deposit request submitted successfully for approval.");
      setAmount("");
      setDescription("");
      await Promise.all([refetchAccounts(), refetchRequests()]);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to submit deposit request. Please try again.";
      setErrorMessage(message);
    }
  };

  const isLoading = accountsLoading || requestsLoading;

  return (
    <CustomerBankingGuard>
      <div className="mx-auto max-w-6xl space-y-6">
      {/* 1. Page Header with Breadcrumbs & Back Navigation */}
      <DepositHeader
        onBack={() => router.push("/dashboard/customer/deposits-withdrawals")}
      />

      {/* 2. Loading Skeleton State */}
      {isLoading ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="h-96 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse lg:col-span-2" />
          <div className="space-y-6">
            <div className="h-44 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
            <div className="h-44 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
          </div>
        </div>
      ) : !selectedAccount ? (
        /* Empty Account Warning */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--warning)]/30 bg-(--surface) p-8 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--warning)]/10 text-[var(--warning)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-(--text-primary)">
            No Active Bank Account Found
          </h2>
          <p className="text-xs text-(--text-secondary) max-w-md">
            An active depository account is required before submitting deposit requests. Please contact bank administration to activate your account.
          </p>
        </div>
      ) : (
        /* 3. Main Two-Column Layout */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {/* Left Column (2 Cols): Deposit Form with Review Step */}
          <DepositForm
            accounts={accounts}
            selectedAccount={selectedAccount}
            onAccountChange={setSelectedAccountId}
            channel={channel}
            onChannelChange={setChannel}
            amount={amount}
            onAmountChange={setAmount}
            description={description}
            onDescriptionChange={setDescription}
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            onCancel={() =>
              router.push("/dashboard/customer/deposits-withdrawals")
            }
          />

          {/* Right Column (1 Col): Account Summary & Deposit Verification Guidelines */}
          <DepositAccountSummary selectedAccount={selectedAccount} />
        </div>
      )}

      {/* 4. Recent Deposit Requests History Ledger */}
      <RecentDepositsCard
        deposits={recentDeposits}
        onViewAll={() =>
          router.push("/dashboard/customer/deposits-withdrawals")
        }
      />
      </div>
    </CustomerBankingGuard>
  );
}
