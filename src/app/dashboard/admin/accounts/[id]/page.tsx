"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardContent,
  Chip,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Landmark,
  Receipt,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Snowflake,
  Wallet,
} from "lucide-react";
import type { IAccount, TAccountStatus } from "@/types/account.type";
import type { ITransaction } from "@/types/transaction.type";
import { useGetAccountByIdQuery } from "@/redux/features/account";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import AdminAccountLimitsModal from "@/components/admin/accounts/AdminAccountLimitsModal";
import AdminFreezeGovernanceModal from "@/components/admin/accounts/AdminFreezeGovernanceModal";
import TransactionReceiptModal from "@/components/transaction/TransactionReceiptModal";

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusColor(status: TAccountStatus | string) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Frozen":
      return "warning" as const;
    case "Inactive":
    case "Blocked":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

function getTxnStatusColor(status: string) {
  switch (status) {
    case "Completed":
      return "success" as const;
    case "Pending":
      return "warning" as const;
    case "Flagged":
    case "Failed":
    case "Reversed":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

export default function AdminAccountDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const routeId = params?.id ?? "";

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAccountByIdQuery(routeId, {
      skip: !routeId,
    });

  const account: IAccount | undefined = data?.data;

  const {
    data: txnsData,
    isLoading: txnsLoading,
    isError: txnsError,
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

  const recentSummary = useMemo(() => {
    const totalCount = txnsData?.pagination?.total ?? transactions.length;
    const completedCount = transactions.filter(
      (t) => t.status === "Completed",
    ).length;
    const recentVolume = transactions.reduce(
      (sum, t) => sum + Number(t.amount ?? 0),
      0,
    );
    return { totalCount, completedCount, recentVolume };
  }, [transactions, txnsData?.pagination?.total]);

  const [copiedAcc, setCopiedAcc] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const copyLock = useRef(false);
  const [isLimitsOpen, setIsLimitsOpen] = useState(false);
  const [isFreezeOpen, setIsFreezeOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<ITransaction | null>(
    null,
  );

  const handleCopyAccountNumber = async () => {
    if (!account?.accountNumber || copyLock.current) return;
    copyLock.current = true;
    setIsCopying(true);
    setCopiedAcc(false);
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 1800);
    } catch {
      toast.danger("Unable to copy account number.");
    } finally {
      copyLock.current = false;
      setIsCopying(false);
    }
  };

  const handleGovernanceSuccess = async () => {
    await refetch();
    if (account?.accountNumber) {
      await refetchTxns();
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-12 text-center flex flex-col items-center justify-center gap-3 shadow-sm">
          <Spinner size="md" color="accent" />
          <span className="text-sm text-muted-foreground">
            Loading account governance details...
          </span>
        </Card>
      </div>
    );
  }

  if (isError || !account) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>
              Failed to load account details or account not found.
            </AlertTitle>
            <AlertDescription className="mt-1">
              Verify the account identifier and your Admin authorization, then
              retry.
            </AlertDescription>
          </AlertContent>
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => router.push("/dashboard/admin/accounts")}
            className="gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Accounts</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onPress={() => refetch()}
            className="cursor-pointer"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const isFrozen = account.status === "Frozen";
  const holderName = account.ownerName || account.customerName || "Customer";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-3">
          <Button
            isIconOnly
            size="sm"
            variant="outline"
            aria-label="Back to accounts"
            onPress={() => router.push("/dashboard/admin/accounts")}
            className="shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Account Governance Details
              </h1>
              <Chip
                size="sm"
                variant="soft"
                color={getStatusColor(account.status)}
                className="font-semibold"
              >
                {account.status}
              </Chip>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Account No:</span>
              <span className="font-mono font-bold text-foreground">
                {account.accountNumber || "N/A"}
              </span>
              <button
                type="button"
                onClick={handleCopyAccountNumber}
                disabled={isCopying}
                aria-busy={isCopying}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                aria-label="Copy account number"
              >
                {copiedAcc ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <span>•</span>
              <span>Opened {formatDate(account.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => handleGovernanceSuccess()}
            isDisabled={isFetching}
            className="gap-1.5 font-medium cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onPress={() => setIsLimitsOpen(true)}
            className="gap-1.5 font-semibold text-blue-600 dark:text-blue-400 cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Adjust Limits</span>
          </Button>

          <Button
            size="sm"
            variant={isFrozen ? "primary" : "danger-soft"}
            onPress={() => setIsFreezeOpen(true)}
            className="gap-1.5 font-semibold cursor-pointer"
          >
            {isFrozen ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Unfreeze Account</span>
              </>
            ) : (
              <>
                <Snowflake className="h-3.5 w-3.5" />
                <span>Freeze Account</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Frozen Account Governance Banner */}
      {isFrozen && (
        <Alert status="warning">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Account Currently Frozen</AlertTitle>
            <AlertDescription className="mt-0.5">
              Deposits, withdrawals, and fund transfers are blocked for this
              account.
              {account.statusReason
                ? ` Governance note: "${account.statusReason}"`
                : ""}
            </AlertDescription>
          </AlertContent>
        </Alert>
      )}

      {/* Financial Overview KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm">
          <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-muted-foreground">
                Current Balance
              </span>
              <span className="block text-xl font-bold text-foreground tabular-nums truncate">
                {formatBdt(account.balance)}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Available liquidity ({account.currency || "BDT"})
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm">
          <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-muted-foreground">
                Daily Transfer Limit
              </span>
              <span className="block text-xl font-bold text-foreground tabular-nums truncate">
                {formatBdt(account.dailyLimit ?? 50000)}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Max daily outflow cap
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm">
          <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-muted-foreground">
                Max Single Transaction
              </span>
              <span className="block text-xl font-bold text-foreground tabular-nums truncate">
                {formatBdt(account.maxSingleTransaction ?? 25000)}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Per-transfer ceiling
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm">
          <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-muted-foreground">
                Minimum Balance
              </span>
              <span className="block text-xl font-bold text-foreground tabular-nums truncate">
                {formatBdt(account.minBalance ?? 0)}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Required reserve floor
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid: Account Info + Recent Transaction Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Account Information Card */}
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm lg:col-span-2">
          <CardContent className="space-y-4 p-0">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Account Information
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Core ledger metadata and ownership summary
                  </p>
                </div>
              </div>
              <Chip
                size="sm"
                variant="soft"
                color={getStatusColor(account.status)}
                className="font-semibold"
              >
                {account.status}
              </Chip>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/15 p-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Customer Name
                </span>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <Avatar size="sm" variant="soft" color="accent">
                    <AvatarFallback className="text-xs font-bold">
                      {holderName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-semibold text-foreground">
                    {holderName}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/15 p-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Account Number
                </span>
                <p className="mt-1.5 font-mono text-sm font-bold text-foreground">
                  {account.accountNumber}
                </p>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/15 p-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Account Type
                </span>
                <p className="mt-1.5 text-sm font-semibold text-foreground">
                  {account.accountType}
                </p>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/15 p-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Creation Date
                </span>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{formatDateTime(account.createdAt)}</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Transaction Summary Card */}
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-0">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Recent Activity Summary
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Latest 10 ledger records
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/15 px-3.5 py-2.5">
                  <span className="text-muted-foreground">
                    Matched Ledger Entries
                  </span>
                  <span className="font-bold text-foreground tabular-nums">
                    {recentSummary.totalCount}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/15 px-3.5 py-2.5">
                  <span className="text-muted-foreground">
                    Completed (Recent)
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {recentSummary.completedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/15 px-3.5 py-2.5">
                  <span className="text-muted-foreground">
                    Recent Gross Volume
                  </span>
                  <span className="font-bold text-foreground tabular-nums">
                    {formatBdt(recentSummary.recentVolume)}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/dashboard/admin/transactions?search=${encodeURIComponent(account.accountNumber)}`}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10 transition"
            >
              <span>Inspect Full Ledger</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Account Activity Table */}
      <Card className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
        <div className="flex flex-col gap-2 border-b border-border/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Account Activity
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Recent transactions linked to {account.accountNumber}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onPress={() => refetchTxns()}
            isDisabled={txnsLoading}
            className="gap-1.5 text-xs font-medium self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${txnsLoading ? "animate-spin" : ""}`}
            />
            <span>Refresh Activity</span>
          </Button>
        </div>

        <CardContent className="p-0">
          {txnsLoading ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
              <Spinner size="md" color="accent" />
              <span>Loading account transactions...</span>
            </div>
          ) : txnsError ? (
            <div className="p-6">
              <Alert status="danger">
                <AlertIndicator />
                <AlertContent>
                  <AlertTitle>Failed to load account activity</AlertTitle>
                  <AlertDescription className="mt-1">
                    Could not retrieve recent transactions for this account.
                  </AlertDescription>
                </AlertContent>
              </Alert>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No transactions recorded for this account yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-white whitespace-nowrap">
                      Transaction ID
                    </th>
                    <th className="px-4 py-3 text-white whitespace-nowrap">
                      Type
                    </th>
                    <th className="px-4 py-3 text-right text-white whitespace-nowrap">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-center text-white whitespace-nowrap">
                      Status
                    </th>
                    <th className="px-4 py-3 text-white whitespace-nowrap">
                      Date
                    </th>
                    <th className="px-4 py-3 text-right text-white whitespace-nowrap">
                      Receipt
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {transactions.map((txn) => {
                    const isCredit =
                      txn.type === "Deposit" ||
                      txn.type === "Opening Balance" ||
                      txn.type === "Loan Disbursement" ||
                      txn.receiverAccount === account.accountNumber;

                    return (
                      <tr
                        key={txn.id}
                        className="transition-colors hover:bg-muted/25"
                      >
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                          {txn.transactionId}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                            {isCredit ? (
                              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                            )}
                            <span>{txn.type}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap font-bold text-foreground tabular-nums">
                          {formatBdt(txn.amount)}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={getTxnStatusColor(txn.status)}
                            className="font-semibold text-[11px]"
                          >
                            {txn.status}
                          </Chip>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                          {formatDateTime(txn.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() => setSelectedReceipt(txn)}
                            className="h-7 gap-1 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 cursor-pointer"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            <span>Receipt</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Limit Adjustment Modal */}
      <AdminAccountLimitsModal
        isOpen={isLimitsOpen}
        account={account}
        onClose={() => setIsLimitsOpen(false)}
        onSuccess={handleGovernanceSuccess}
      />

      {/* Admin Freeze / Unfreeze Governance Modal */}
      <AdminFreezeGovernanceModal
        isOpen={isFreezeOpen}
        account={account}
        onClose={() => setIsFreezeOpen(false)}
        onSuccess={handleGovernanceSuccess}
      />

      {/* Transaction Receipt Modal */}
      <TransactionReceiptModal
        transaction={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
