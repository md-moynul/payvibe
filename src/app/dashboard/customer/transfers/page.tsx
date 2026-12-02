"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { ShieldAlert } from "lucide-react";
import TransferHeader from "@/components/transfer/TransferHeader";
import CustomerBankingGuard from "@/components/customer-dashboard/CustomerBankingGuard";
import TransferForm from "@/components/transfer/TransferForm";
import TransferAccountSummary from "@/components/transfer/TransferAccountSummary";
import RecentTransfersCard from "@/components/transfer/RecentTransfersCard";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";
import {
  useGetTransactionsQuery,
  useTransferFundsMutation,
} from "@/redux/features/transaction/transaction.api";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import type { IAccount } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";

export default function CustomerTransfersPage() {
  const router = useRouter();

  const {
    data: accountsData,
    isLoading: accountsLoading,
    refetch: refetchAccounts,
  } = useGetAccountsQuery();

  const accounts = useMemo<IAccount[]>(
    () => (accountsData?.data as IAccount[] | undefined) ?? [],
    [accountsData],
  );
  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.status === "Active"),
    [accounts],
  );

  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [recipientAccountNumber, setRecipientAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [description, setDescription] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(
    null,
  );

  const [transferFunds, { isLoading: isTransferring }] =
    useTransferFundsMutation();

  const { data: txnsData, refetch: refetchTxns } = useGetTransactionsQuery({
    type: "Transfer",
    page: 1,
    limit: 5,
  });

  const recentTransfers = useMemo<ITransaction[]>(
    () => txnsData?.data ?? [],
    [txnsData],
  );

  const selectedAccount = useMemo(
    () =>
      activeAccounts.find((account) => account.id === selectedAccountId) ??
      activeAccounts[0],
    [activeAccounts, selectedAccountId],
  );

  const handleSubmit = async (fromAccountId: string) => {
    setErrorMessage(null);

    const sourceAccount = activeAccounts.find(
      (account) => account.id === fromAccountId,
    );
    if (!sourceAccount || selectedAccount?.id !== fromAccountId) {
      setErrorMessage(
        "Your source account changed. Please review the transfer again.",
      );
      return;
    }

    const numericAmount = Number(amount);
    if (!recipientAccountNumber.trim()) {
      setErrorMessage("Please enter a valid recipient account number.");
      return;
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMessage("Please enter a valid transfer amount.");
      return;
    }

    if (numericAmount > sourceAccount.balance) {
      setErrorMessage(
        `Insufficient balance. Available: ৳${sourceAccount.balance.toLocaleString("en-BD")}`,
      );
      return;
    }

    if (!/^\d{4,6}$/.test(pin.trim())) {
      setErrorMessage("Please enter your 4–6 digit security transaction PIN.");
      return;
    }

    try {
      const res = await transferFunds({
        fromAccountId,
        recipientAccountNumber: recipientAccountNumber.trim().toUpperCase(),
        amount: numericAmount,
        pin: pin.trim(),
        description: description.trim(),
      }).unwrap();

      toast.success(res.message || "Transfer completed successfully.");
      setRecipientAccountNumber("");
      setAmount("");
      setPin("");
      setDescription("");
      await Promise.all([refetchAccounts(), refetchTxns()]);
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to transfer funds. Please check your details and try again.";
      setErrorMessage(message);
    }
  };

  return (
    <CustomerBankingGuard>
      <div className="mx-auto max-w-6xl space-y-6">
      {/* 1. Header with Breadcrumbs & Back Navigation */}
      <TransferHeader
        onBack={() => router.push("/dashboard/customer/transactions")}
      />

      {/* 2. Loading Skeleton State */}
      {accountsLoading ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="h-96 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse lg:col-span-2" />
          <div className="space-y-6">
            <div className="h-44 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
            <div className="h-44 rounded-2xl border border-(--border) bg-(--surface-secondary) animate-pulse" />
          </div>
        </div>
      ) : activeAccounts.length === 0 ? (
        /* Empty Account Warning */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-(--warning)/30 bg-(--surface) p-8 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--warning)/10 text-(--warning)">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-(--text-primary)">
            No Active Bank Account Found
          </h2>
          <p className="text-xs text-(--text-secondary) max-w-md">
            An active depository checking or savings account is required before initiating money transfers. Please contact bank administration to activate an account.
          </p>
        </div>
      ) : (
        /* 3. Main Two-Column Transfer Layout */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {/* Left Column (2 Cols): Transfer Form with Review Step */}
          <TransferForm
            key={selectedAccount?.id ?? "no-account"}
            accounts={activeAccounts}
            selectedAccount={selectedAccount}
            onAccountChange={setSelectedAccountId}
            recipientAccountNumber={recipientAccountNumber}
            onRecipientChange={setRecipientAccountNumber}
            amount={amount}
            onAmountChange={setAmount}
            pin={pin}
            onPinChange={setPin}
            description={description}
            onDescriptionChange={setDescription}
            errorMessage={errorMessage}
            isTransferring={isTransferring}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/dashboard/customer/transactions")}
          />

          {/* Right Column (1 Col): Account Summary, Daily Limits, & Security Safeguards */}
          <TransferAccountSummary selectedAccount={selectedAccount} />
        </div>
      )}

      {/* 4. Recent Outgoing Transfers Ledger */}
      <RecentTransfersCard
        transfers={recentTransfers}
        onViewReceipt={(txn) => setSelectedReceipt(txn)}
        onViewAll={() => router.push("/dashboard/customer/transactions")}
      />

      {/* 5. Digital Receipt Modal */}
      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
      </div>
    </CustomerBankingGuard>
  );
}
