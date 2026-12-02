"use client";

import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  AlertContent,
  AlertIndicator,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardContent,
  Chip,
  Spinner,
} from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Landmark,
  Mail,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { IAccount } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";
import { useGetAccountByIdQuery } from "@/redux/features/account";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";

function getStatusColor(status: string) {
  switch (status) {
    case "Active":
      return "success";
    case "Frozen":
      return "warning";
    default:
      return "default";
  }
}

export default function StaffAccountDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const routeId = params?.id ?? "";

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGetAccountByIdQuery(routeId, {
    skip: !routeId,
  });

  const account: IAccount | undefined = data?.data;

  const {
    data: txnsData,
    isLoading: txnsLoading,
    refetch: refetchTxns,
  } = useGetTransactionsQuery(
    {
      search: account?.accountNumber || undefined,
      page: 1,
      limit: 10,
    },
    {
      skip: !account?.accountNumber,
    },
  );

  const transactions = useMemo<ITransaction[]>(
    () => txnsData?.data ?? [],
    [txnsData],
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <Card className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-(--border) bg-(--surface) p-12 text-center shadow-xs">
          <Spinner size="md" color="accent" />
          <span className="text-sm text-(--text-muted)">
            Loading account details...
          </span>
        </Card>
      </div>
    );
  }

  if (isError || !account) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <Alert status="danger" className="rounded-2xl">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>
              Failed to load account details or account not found.
            </AlertTitle>
          </AlertContent>
        </Alert>
        <div className="flex justify-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => router.push("/dashboard/staff/accounts")}
            className="rounded-xl font-semibold"
          >
            Back to Staff Accounts
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onPress={() => refetch()}
            className="rounded-xl font-semibold"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const holderName = account.customerName || account.ownerName || "Customer";
  const holderInitials = holderName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            isIconOnly
            size="sm"
            variant="outline"
            aria-label="Back to staff accounts"
            onPress={() => router.push("/dashboard/staff/accounts")}
            className="rounded-xl border-(--border) cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip
                size="sm"
                variant="soft"
                color="accent"
                className="font-semibold bg-(--primary-soft) text-(--primary)"
              >
                Staff Portal
              </Chip>
              <Chip
                size="sm"
                variant="soft"
                color={getStatusColor(account.status)}
                className="font-semibold"
              >
                {account.status}
              </Chip>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-(--text-primary)">
              Account Details
            </h1>
            <p className="text-xs text-(--text-muted)">
              Account No:{" "}
              <span className="font-mono font-semibold text-(--text-primary) select-all">
                {account.accountNumber || "N/A"}
              </span>{" "}
              • ID: <span className="font-mono">{account.id}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => {
              refetch();
              if (account.accountNumber) refetchTxns();
            }}
            className="gap-1.5 rounded-xl border-(--border) font-semibold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Top 3 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs">
          <CardContent className="flex items-start justify-between gap-3 p-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                Current Balance
              </p>
              <p className="mt-2 text-2xl font-bold text-(--text-primary)">
                ৳{(account.balance ?? 0).toLocaleString("en-BD")}
              </p>
              <p className="mt-1 text-xs text-(--text-muted)">
                Min balance required: ৳
                {(account.minBalance ?? 0).toLocaleString("en-BD")}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-(--primary-soft) text-(--primary)">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs">
          <CardContent className="flex items-start justify-between gap-3 p-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                Account Type &amp; Limits
              </p>
              <p className="mt-2 text-lg font-bold text-(--text-primary)">
                {account.accountType}
              </p>
              <p className="mt-1 text-xs text-(--text-muted)">
                Daily: ৳{(account.dailyLimit ?? 50000).toLocaleString("en-BD")} •
                Single: ৳
                {(account.maxSingleTransaction ?? 25000).toLocaleString("en-BD")}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs">
          <CardContent className="flex items-start justify-between gap-3 p-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                Currency &amp; Created
              </p>
              <p className="mt-2 text-lg font-bold text-(--text-primary)">
                {account.currency || "BDT"}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-(--text-muted)">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {account.createdAt
                    ? new Date(account.createdAt).toLocaleDateString("en-BD", {
                        dateStyle: "medium",
                      })
                    : "—"}
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Holder Card */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-xs">
        <CardContent className="flex flex-col gap-4 p-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar size="md" variant="soft" color="accent">
              <AvatarFallback className="font-bold text-sm">
                {holderInitials || "CU"}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-xs font-medium text-(--text-muted)">
                Account Holder
              </p>
              <h2 className="text-base font-bold text-(--text-primary)">
                {holderName}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-(--text-secondary)">
                {account.customerEmail && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {account.customerEmail}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onPress={() => router.push("/dashboard/staff/customers")}
            className="rounded-xl border-(--border) font-semibold w-fit cursor-pointer"
          >
            View Customer Directory
          </Button>
        </CardContent>
      </Card>

      {/* Live Transaction History for This Account */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-(--border) px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--primary-soft) text-(--primary)">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-(--text-primary)">
                Account Transaction History
              </h2>
              <p className="text-xs text-(--text-muted)">
                Recent ledger records matching {account.accountNumber}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onPress={() => router.push("/dashboard/staff/transactions")}
            className="rounded-xl border-(--border) text-xs font-semibold cursor-pointer"
          >
            All Transactions
          </Button>
        </div>

        {txnsLoading ? (
          <div className="flex items-center justify-center gap-2 p-10">
            <Spinner size="sm" color="accent" />
            <span className="text-xs text-(--text-muted)">
              Loading transaction history...
            </span>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-(--text-primary)">
              No transactions recorded for this account yet
            </p>
            <p className="mt-1 text-xs text-(--text-muted)">
              Opening balances, deposits, withdrawals, transfers, and loan
              activity will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5 whitespace-nowrap">Transaction ID</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Type</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Counterparty</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Amount</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border)">
                {transactions.map((txn) => {
                  const isIncoming =
                    txn.receiverAccount === account.accountNumber;
                  return (
                    <tr
                      key={txn.id}
                      className="hover:bg-(--surface-secondary)/50 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-(--text-primary) whitespace-nowrap">
                        {txn.transactionId}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-(--text-primary)">
                          {isIncoming ? (
                            <ArrowDownLeft
                              className="h-3.5 w-3.5 text-emerald-500"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUpRight
                              className="h-3.5 w-3.5 text-amber-500"
                              aria-hidden="true"
                            />
                          )}
                          {txn.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-(--text-muted) whitespace-nowrap">
                        {isIncoming
                          ? txn.senderAccount || "BANK-ORIGINATED"
                          : txn.receiverAccount || "—"}
                      </td>
                      <td className="px-5 py-3.5 font-bold whitespace-nowrap">
                        <span
                          className={
                            isIncoming
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-(--text-primary)"
                          }
                        >
                          {isIncoming ? "+" : "-"}৳
                          {Number(txn.amount ?? 0).toLocaleString("en-BD")}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={
                            txn.status === "Completed"
                              ? "success"
                              : txn.status === "Flagged" || txn.flagged
                                ? "danger"
                                : "warning"
                          }
                          className="text-xs font-semibold"
                        >
                          {txn.flagged ? "Flagged" : txn.status}
                        </Chip>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-(--text-muted) whitespace-nowrap">
                        {txn.createdAt
                          ? new Date(txn.createdAt).toLocaleString("en-BD", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
