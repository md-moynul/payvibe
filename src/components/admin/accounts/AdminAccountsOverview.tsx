"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  toast,
} from "@heroui/react";
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Filter,
  Landmark,
  PauseCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sliders,
  Snowflake,
  Wallet,
  X,
} from "lucide-react";
import type {
  IAccount,
  TAccountStatus,
  TAccountType,
} from "@/types/account.type";
import { useGetAccountsQuery } from "@/redux/features/account";
import CreateAccountModal from "@/components/account/CreateAccountModal";
import AdminAccountLimitsModal from "./AdminAccountLimitsModal";
import AdminFreezeGovernanceModal from "./AdminFreezeGovernanceModal";

const ACCOUNT_TYPE_OPTIONS: { label: string; value: "ALL" | TAccountType }[] = [
  { label: "All Account Types", value: "ALL" },
  { label: "Savings Account", value: "Savings Account" },
  { label: "Current Account", value: "Current Account" },
  { label: "Business Account", value: "Business Account" },
];

const ACCOUNT_STATUS_OPTIONS: {
  label: string;
  value: "ALL" | TAccountStatus;
}[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Active", value: "Active" },
  { label: "Frozen", value: "Frozen" },
  { label: "Inactive", value: "Inactive" },
];

const PAGE_SIZE = 10;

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

function getStatusColor(status: TAccountStatus) {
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

export default function AdminAccountsOverview() {
  const router = useRouter();
  const { data, isLoading, isFetching, isError, refetch } =
    useGetAccountsQuery();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | TAccountType>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TAccountStatus>(
    "ALL",
  );
  const [page, setPage] = useState(1);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);
  const [isCopying, setIsCopying] = useState(false);
  const copyLock = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [limitsModalAccount, setLimitsModalAccount] = useState<IAccount | null>(
    null,
  );
  const [freezeModalAccount, setFreezeModalAccount] = useState<IAccount | null>(
    null,
  );

  const accounts: IAccount[] = useMemo(() => data?.data ?? [], [data]);

  const stats = useMemo(() => {
    const totalAccounts = accounts.length;
    const activeAccounts = accounts.filter((a) => a.status === "Active").length;
    const frozenAccounts = accounts.filter((a) => a.status === "Frozen").length;
    const inactiveAccounts = accounts.filter(
      (a) => a.status === "Inactive" || a.status === "Blocked",
    ).length;
    const totalBalance = accounts.reduce(
      (sum, a) => sum + Number(a.balance ?? 0),
      0,
    );

    return {
      totalAccounts,
      activeAccounts,
      frozenAccounts,
      inactiveAccounts,
      totalBalance,
    };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (typeFilter !== "ALL" && acc.accountType !== typeFilter) return false;
      if (statusFilter !== "ALL" && acc.status !== statusFilter) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchNumber = (acc.accountNumber || "").toLowerCase().includes(q);
        const matchName = (acc.ownerName || acc.customerName || "")
          .toLowerCase()
          .includes(q);
        const matchEmail = (acc.ownerEmail || acc.customerEmail || "")
          .toLowerCase()
          .includes(q);

        if (!matchNumber && !matchName && !matchEmail) return false;
      }

      return true;
    });
  }, [accounts, typeFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedAccounts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAccounts.slice(start, start + PAGE_SIZE);
  }, [filteredAccounts, safePage]);

  const hasActiveFilters =
    Boolean(search.trim()) || typeFilter !== "ALL" || statusFilter !== "ALL";

  const handleResetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const handleCopyAccountNumber = async (
    e: React.MouseEvent,
    accountNumber: string,
  ) => {
    e.stopPropagation();
    if (copyLock.current) return;
    copyLock.current = true;
    setIsCopying(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    setCopiedAcc(null);
    try {
      await navigator.clipboard.writeText(accountNumber);
    } catch {
      setCopiedAcc(null);
      toast.danger("Unable to copy account number.");
      return;
    } finally {
      copyLock.current = false;
      setIsCopying(false);
    }
    setCopiedAcc(accountNumber);
    copyTimer.current = setTimeout(() => setCopiedAcc(null), 1800);
  };

  const kpiCards = [
    {
      label: "Total Accounts",
      value: stats.totalAccounts.toLocaleString("en-BD"),
      subtext: "Registered core ledger accounts",
      icon: Landmark,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Active Accounts",
      value: stats.activeAccounts.toLocaleString("en-BD"),
      subtext: "Operational & transacting",
      icon: CheckCircle2,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Frozen Accounts",
      value: stats.frozenAccounts.toLocaleString("en-BD"),
      subtext: "Restricted pending review",
      icon: SnowFlakeIcon,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Inactive Accounts",
      value: stats.inactiveAccounts.toLocaleString("en-BD"),
      subtext: "Dormant or deactivated",
      icon: PauseCircle,
      badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
    {
      label: "Total Balance",
      value: formatBdt(stats.totalBalance),
      subtext: "Combined BDT liquidity",
      icon: Wallet,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Account Governance
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Monitor customer bank accounts, enforce transaction limits, and
            manage freeze controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => refetch()}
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
            variant="primary"
            onPress={() => setIsCreateOpen(true)}
            className="gap-1.5 font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Open Account</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm"
            >
              <CardContent className="flex flex-row items-center gap-3.5 p-0 animate-pulse">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-muted/60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 rounded bg-muted/60" />
                  <div className="h-6 w-20 rounded bg-muted/80" />
                  <div className="h-2.5 w-28 rounded bg-muted/50" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpiCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.label}
                className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
              >
                <CardContent className="flex h-full flex-row items-center gap-3.5 p-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.badgeClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-muted-foreground truncate">
                      {item.label}
                    </span>
                    <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums truncate">
                      {item.value}
                    </span>
                    <span className="block text-[11px] text-muted-foreground/80 truncate">
                      {item.subtext}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load bank accounts</AlertTitle>
            <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>
                Please verify your Admin session authorization and try again.
              </span>
              <Button size="sm" variant="outline" onPress={() => refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </AlertContent>
        </Alert>
      )}

      {/* Search & Filter Toolbar */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) p-2.5 sm:p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter Icon Badge */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Filter className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-card animate-pulse" />
            )}
          </div>

          {/* Search Input */}
          <div className="relative min-w-52.5 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by account number, customer name, or email..."
              className="h-10 w-full rounded-xl border border-(--border) bg-background pl-9 pr-8 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground/70 hover:border-border focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Account Type Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as "ALL" | TAccountType);
                setPage(1);
              }}
              aria-label="Filter by account type"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Account Status Filter */}
          <div className="relative w-full sm:w-40 shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "ALL" | TAccountStatus);
                setPage(1);
              }}
              aria-label="Filter by account status"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {ACCOUNT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              size="sm"
              variant="ghost"
              onPress={handleResetFilters}
              className="h-10 gap-1.5 px-3 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </Card>

      {/* Enterprise Accounts Table */}
      {isLoading ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : filteredAccounts.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Wallet className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No bank accounts match your filters
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search query or adjusting the type and status
            filters.
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Account Number
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Customer Name
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Account Type
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Available Balance
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Account Status
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Daily Limit
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Created Date
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedAccounts.map((acc) => {
                  const isFrozen = acc.status === "Frozen";
                  const isCopied = copiedAcc === acc.accountNumber;
                  const holderName =
                    acc.ownerName || acc.customerName || "Bank Customer";
                  const holderEmail = acc.ownerEmail || acc.customerEmail || "";

                  return (
                    <tr
                      key={acc.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      {/* Account Number */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-foreground select-all">
                            {acc.accountNumber}
                          </span>
                          <button
                            type="button"
                            disabled={isCopying}
                            onClick={(e) =>
                              handleCopyAccountNumber(e, acc.accountNumber)
                            }
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                            title="Copy Account Number"
                            aria-label={`Copy ${acc.accountNumber}`}
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Customer Name */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" variant="soft" color="accent">
                            <AvatarFallback className="text-xs font-bold">
                              {holderName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate max-w-40">
                              {holderName}
                            </p>
                            {holderEmail && (
                              <p className="text-[11px] text-muted-foreground truncate max-w-40">
                                {holderEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Account Type */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs font-medium text-foreground">
                            {acc.accountType}
                          </span>
                        </div>
                      </td>

                      {/* Available Balance */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap font-bold text-foreground tabular-nums">
                        {formatBdt(acc.balance)}
                      </td>

                      {/* Account Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={getStatusColor(acc.status)}
                          className="font-semibold text-[11px]"
                        >
                          {acc.status}
                        </Chip>
                      </td>

                      {/* Daily Transfer Limit */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap text-xs font-semibold text-foreground tabular-nums">
                        {formatBdt(acc.dailyLimit ?? 50000)}
                      </td>

                      {/* Created Date */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(acc.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() =>
                              router.push(
                                `/dashboard/admin/accounts/${encodeURIComponent(acc.id)}`,
                              )
                            }
                            className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-medium cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Details</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => setLimitsModalAccount(acc)}
                            className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
                          >
                            <Sliders className="h-3.5 w-3.5" />
                            <span>Limits</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => setFreezeModalAccount(acc)}
                            className={`h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-semibold cursor-pointer ${
                              isFrozen
                                ? "text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                                : "text-amber-600 hover:bg-amber-500/10 dark:text-amber-400"
                            }`}
                          >
                            {isFrozen ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Unfreeze</span>
                              </>
                            ) : (
                              <>
                                <Snowflake className="h-3.5 w-3.5" />
                                <span>Freeze</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {(safePage - 1) * PAGE_SIZE + 1}
              </span>
              –
              <span className="font-semibold text-foreground">
                {Math.min(safePage * PAGE_SIZE, filteredAccounts.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {filteredAccounts.length}
              </span>{" "}
              accounts
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                isDisabled={safePage <= 1}
                onPress={() => setPage(Math.max(1, safePage - 1))}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Button>
              <span className="px-2 text-xs font-semibold text-foreground tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                isDisabled={safePage >= totalPages}
                onPress={() => setPage(Math.min(totalPages, safePage + 1))}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Account Modal (Reused) */}
      <CreateAccountModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        mode="create"
        onSuccess={() => refetch()}
      />

      {/* Admin Limit Adjustment Modal */}
      <AdminAccountLimitsModal
        isOpen={Boolean(limitsModalAccount)}
        account={limitsModalAccount}
        onClose={() => setLimitsModalAccount(null)}
        onSuccess={() => refetch()}
      />

      {/* Admin Freeze / Unfreeze Governance Modal */}
      <AdminFreezeGovernanceModal
        isOpen={Boolean(freezeModalAccount)}
        account={freezeModalAccount}
        onClose={() => setFreezeModalAccount(null)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

function SnowFlakeIcon(props: React.SVGProps<SVGSVGElement>) {
  return <Snowflake {...props} />;
}
