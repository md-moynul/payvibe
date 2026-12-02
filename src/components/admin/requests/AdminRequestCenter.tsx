"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "@heroui/react";
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  Inbox,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import type {
  IDepositWithdrawalRequest,
  TRequestStatus,
} from "@/types/request.type";
import { useGetRequestsQuery } from "@/redux/features/request/request.api";
import AdminRequestDecisionModal from "./AdminRequestDecisionModal";

const TYPE_OPTIONS = [
  { label: "All Request Types", value: "ALL" },
  { label: "Deposit", value: "Deposit" },
  { label: "Withdrawal", value: "Withdrawal" },
];

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Pending", value: "Pending" },
  { label: "Approved", value: "Approved" },
  { label: "Rejected", value: "Rejected" },
];

const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Oldest First", value: "oldest" },
  { label: "Amount: High to Low", value: "amount-high" },
  { label: "Amount: Low to High", value: "amount-low" },
];

const PAGE_SIZE = 10;

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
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

function getStatusColor(status: TRequestStatus | string) {
  switch (status) {
    case "Approved":
      return "success" as const;
    case "Rejected":
      return "danger" as const;
    default:
      return "warning" as const;
  }
}

export default function AdminRequestCenter() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search.trim());
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedRequest, setSelectedRequest] =
    useState<IDepositWithdrawalRequest | null>(null);

  useEffect(() => {
    const nextSearch = search.trim();
    if (nextSearch === debouncedSearch) return;

    const timeout = setTimeout(() => setDebouncedSearch(nextSearch), 300);
    return () => clearTimeout(timeout);
  }, [search, debouncedSearch]);

  const { currentData, isFetching, isError, refetch } = useGetRequestsQuery({
    search: debouncedSearch || undefined,
    type: typeFilter !== "ALL" ? typeFilter : undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  const isPending = isFetching && !currentData;
  const requests = useMemo<IDepositWithdrawalRequest[]>(
    () => currentData?.data ?? [],
    [currentData],
  );

  const summary = currentData?.summary ?? {
    totalRequests: requests.length,
    pendingRequests: requests.filter((r) => r.status === "Pending").length,
    approvedRequests: requests.filter((r) => r.status === "Approved").length,
    rejectedRequests: requests.filter((r) => r.status === "Rejected").length,
    depositRequests: requests.filter((r) => r.type === "Deposit").length,
    withdrawalRequests: requests.filter((r) => r.type === "Withdrawal").length,
  };

  const pagination = currentData?.pagination ?? {
    total: requests.length,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    typeFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    sort !== "newest";

  const handleResetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setSort("newest");
    setPage(1);
  };

  const kpiCards = [
    {
      label: "Total Requests",
      value: summary.totalRequests.toLocaleString("en-BD"),
      subtext: "All submitted requests",
      icon: Inbox,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Pending Requests",
      value: summary.pendingRequests.toLocaleString("en-BD"),
      subtext: "Awaiting decision",
      icon: Clock,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Approved Requests",
      value: summary.approvedRequests.toLocaleString("en-BD"),
      subtext: "Settled to ledger",
      icon: CheckCircle2,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Rejected Requests",
      value: summary.rejectedRequests.toLocaleString("en-BD"),
      subtext: "Declined requests",
      icon: XCircle,
      badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
    {
      label: "Deposit Requests",
      value: summary.depositRequests.toLocaleString("en-BD"),
      subtext: "Inbound cash requests",
      icon: ArrowDownLeft,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Withdrawal Requests",
      value: summary.withdrawalRequests.toLocaleString("en-BD"),
      subtext: "Outbound cash requests",
      icon: ArrowUpRight,
      badgeClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            System-wide Request Center
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review and authorize customer deposit and withdrawal requests with
            atomic ledger settlement.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onPress={() => refetch()}
          isDisabled={isFetching}
          className="gap-1.5 font-medium self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* 6 Real-Data KPI Cards */}
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm"
            >
              <CardContent className="flex flex-row items-center gap-3 p-0 animate-pulse">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-muted/60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-20 rounded bg-muted/60" />
                  <div className="h-5 w-14 rounded bg-muted/80" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Unable to load requests</AlertTitle>
            <AlertDescription>
              Refresh to retry the current filters.
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : currentData ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.label}
                className="h-full rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
              >
                <CardContent className="flex h-full flex-row items-center gap-3 p-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.badgeClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] font-medium text-muted-foreground truncate">
                      {item.label}
                    </span>
                    <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums truncate">
                      {item.value}
                    </span>
                    <span className="block text-[10px] text-muted-foreground/80 truncate">
                      {item.subtext}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* Error State */}
      {isError && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load system requests</AlertTitle>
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

      {/* Server-side Search & Filter Toolbar */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) p-2.5 sm:p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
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
              placeholder="Search by request ID, customer name, email, or account..."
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

          {/* Request Type Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by request type"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Status Filter */}
          <div className="relative w-full sm:w-40 shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by request status"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Sort */}
          <div className="relative w-full sm:w-44 shrink-0">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort requests"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-8 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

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

      {/* Unified Requests Table */}
      {isPending ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : isError ? null : !currentData ? null : requests.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Inbox className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No requests match your filters
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search query or adjusting the request type and
            status filters.
          </p>
        </Card>
      ) : (
        <div
          aria-busy={isFetching}
          className={`overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm transition-opacity duration-200 ${
            isFetching ? "opacity-50" : ""
          }`}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Request ID
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Customer Name
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Account Number
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Type
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Amount
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Submitted
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {requests.map((req) => {
                  const isPending = req.status === "Pending";
                  const isDeposit = req.type === "Deposit";
                  const holderName = req.customerName || "Customer";

                  return (
                    <tr
                      key={req.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      {/* Request ID */}
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                        {req.id.slice(-8).toUpperCase()}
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
                            <p className="text-xs font-semibold text-foreground truncate max-w-37.5">
                              {holderName}
                            </p>
                            {req.customerEmail && (
                              <p className="text-[11px] text-muted-foreground truncate max-w-37.5">
                                {req.customerEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Account Number */}
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                        {req.accountNumber || "—"}
                      </td>

                      {/* Request Type */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isDeposit
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {isDeposit ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                          <span>{req.type}</span>
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap font-bold text-foreground tabular-nums">
                        {formatBdt(req.amount)}
                      </td>

                      {/* Submission Date */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(req.createdAt)}
                      </td>

                      {/* Current Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={getStatusColor(req.status)}
                          className="font-semibold text-[11px]"
                        >
                          {req.status}
                        </Chip>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant={isPending ? "primary" : "outline"}
                          onPress={() => setSelectedRequest(req)}
                          className="h-8 gap-1 rounded-xl px-2.5 text-xs font-semibold cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{isPending ? "Review & Decide" : "Details"}</span>
                        </Button>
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
                {(pagination.page - 1) * pagination.limit + 1}
              </span>
              –
              <span className="font-semibold text-foreground">
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.total,
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {pagination.total}
              </span>{" "}
              requests
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page <= 1}
                onPress={() => setPage(Math.max(1, pagination.page - 1))}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Button>
              <span className="px-2 text-xs font-semibold text-foreground tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page >= pagination.totalPages}
                onPress={() =>
                  setPage(
                    Math.min(pagination.totalPages, pagination.page + 1),
                  )
                }
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Request Details & Admin Decision Modal */}
      <AdminRequestDecisionModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onSuccess={(decisionStatus) => {
          if (decisionStatus === "Rejected" && statusFilter === "Pending") {
            setPage(1);
          }
          void refetch();
        }}
      />
    </div>
  );
}
