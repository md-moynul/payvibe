"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "@heroui/react";
import {
  ArrowUpDown,
  Banknote,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  Landmark,
  RefreshCw,
  RotateCcw,
  Search,
  UserSearch,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type { ILoan, TLoanStatus } from "@/types/loan.type";
import { useGetLoansQuery } from "@/redux/features/loan/loan.api";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import LoanScheduleModal from "@/components/loan/LoanScheduleModal";
import AdminLoanDecisionModal from "./AdminLoanDecisionModal";

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Pending & Under Review", value: "PENDING_GROUP" },
  { label: "Pending", value: "Pending" },
  { label: "Under Review", value: "Under Review" },
  { label: "Active (Disbursed)", value: "Active" },
  { label: "Completed", value: "Completed" },
  { label: "Rejected", value: "Rejected" },
];

const LOAN_TYPE_OPTIONS = [
  { label: "All Loan Types", value: "ALL" },
  { label: "Personal Loan", value: "Personal Loan" },
  { label: "Business Loan", value: "Business Loan" },
  { label: "Home Loan", value: "Home Loan" },
  { label: "Education Loan", value: "Education Loan" },
  { label: "Auto Loan", value: "Auto Loan" },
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

function getLoanStatusColor(status: TLoanStatus | string) {
  switch (status) {
    case "Approved":
    case "Active":
    case "Completed":
      return "success" as const;
    case "Under Review":
      return "accent" as const;
    case "Rejected":
      return "danger" as const;
    default:
      return "warning" as const;
  }
}

export default function AdminLoanDecisionCenter() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loanTypeFilter, setLoanTypeFilter] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedLoan, setSelectedLoan] = useState<ILoan | null>(null);
  const [scheduleLoan, setScheduleLoan] = useState<ILoan | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const {
    data: txnsData,
    isFetching: isFetchingTransactions,
    isError: isTransactionsError,
  } = useGetTransactionsQuery(
    { type: "Loan Repayment", loanId: scheduleLoan?.id },
    { skip: !scheduleLoan },
  );

  const {
    currentData,
    isFetching,
    isError,
    refetch,
  } = useGetLoansQuery({
    search: debouncedSearch.trim() || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    loanType: loanTypeFilter !== "ALL" ? loanTypeFilter : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  const hasLoanData = Array.isArray(currentData?.data);
  const isLoadingLoans = isFetching && !hasLoanData;
  const loans = useMemo<ILoan[]>(
    () => currentData?.data ?? [],
    [currentData],
  );
  const summary = currentData?.summary ?? {
    totalLoans: loans.length,
    pendingApplications: loans.filter(
      (l) => l.status === "Pending" || l.status === "Under Review",
    ).length,
    approvedLoans: loans.filter(
      (l) =>
        l.status === "Approved" ||
        l.status === "Active" ||
        l.status === "Completed",
    ).length,
    rejectedLoans: loans.filter((l) => l.status === "Rejected").length,
    totalDisbursedAmount: 0,
    outstandingLoanAmount: 0,
  };

  const pagination = currentData?.pagination ?? {
    total: loans.length,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "ALL" ||
    loanTypeFilter !== "ALL" ||
    sort !== "newest";

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setLoanTypeFilter("ALL");
    setSort("newest");
    setPage(1);
  };

  const kpiCards = [
    {
      label: "Total Loans",
      value: summary.totalLoans.toLocaleString("en-BD"),
      subtext: "All credit applications",
      icon: Landmark,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Pending Applications",
      value: summary.pendingApplications.toLocaleString("en-BD"),
      subtext: "Pending & Under Review",
      icon: Clock,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Approved Loans",
      value: summary.approvedLoans.toLocaleString("en-BD"),
      subtext: "Active & Completed",
      icon: CheckCircle2,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Rejected Loans",
      value: summary.rejectedLoans.toLocaleString("en-BD"),
      subtext: "Declined applications",
      icon: XCircle,
      badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
    {
      label: "Total Disbursed",
      value: formatBdt(summary.totalDisbursedAmount),
      subtext: "Principal released",
      icon: Banknote,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Outstanding Loan",
      value: formatBdt(summary.outstandingLoanAmount),
      subtext: "Remaining receivable",
      icon: Wallet,
      badgeClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Loan Decision Center
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Evaluate credit applications, review staff appraisals, and execute
            atomic loan disbursements.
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
      {isLoadingLoans ? (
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
                  <div className="h-5 w-16 rounded bg-muted/80" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : hasLoanData ? (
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
                    <span className="block text-lg font-bold tracking-tight text-foreground tabular-nums truncate">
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
            <AlertTitle>Failed to load loan applications</AlertTitle>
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
              placeholder="Search by applicant name, email, loan ID, or account..."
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

          {/* Status Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by loan status"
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

          {/* Loan Type Filter */}
          <div className="relative w-full sm:w-40 shrink-0">
            <select
              value={loanTypeFilter}
              onChange={(e) => {
                setLoanTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by loan type"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {LOAN_TYPE_OPTIONS.map((opt) => (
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
              aria-label="Sort loans"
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

      {/* Loan Applications Table */}
      {isLoadingLoans ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : !hasLoanData ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40 text-muted-foreground">
            <Landmark className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Loan applications are unavailable
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Loan data could not be loaded. Please retry the request.
          </p>
        </Card>
      ) : loans.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Landmark className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No loan applications found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search query or adjusting the status and loan type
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
                    Customer &amp; Account
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Loan Amount
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Loan Type
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Rate
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Duration
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Applied Date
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
                {loans.map((loan) => {
                  const canDecide =
                    loan.status === "Pending" || loan.status === "Under Review";
                  const holderName = loan.customerName || "Customer";

                  return (
                    <tr
                      key={loan.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      {/* Customer & Account */}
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
                            <p className="text-[11px] text-muted-foreground font-mono truncate max-w-40">
                              {loan.accountNumber
                                ? `${loan.accountNumber} (${loan.accountStatus || "Active"})`
                                : loan.customerEmail || "No linked account"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Loan Amount */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap font-bold text-foreground tabular-nums">
                        {formatBdt(loan.requestedAmount)}
                      </td>

                      {/* Loan Type */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-foreground">
                        {loan.loanType}
                      </td>

                      {/* Interest Rate */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-xs font-semibold text-foreground tabular-nums">
                        {loan.interestRate ?? 10}%
                      </td>

                      {/* Duration */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {loan.durationMonths} mos
                      </td>

                      {/* Application Date */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(loan.createdAt)}
                      </td>

                      {/* Loan Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={getLoanStatusColor(loan.status)}
                          className="font-semibold text-[11px]"
                        >
                          {loan.status}
                        </Chip>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={canDecide ? "primary" : "outline"}
                            onPress={() => setSelectedLoan(loan)}
                            className="h-8 gap-1 rounded-xl px-2.5 text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{canDecide ? "Review & Decide" : "Details"}</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() => setScheduleLoan(loan)}
                            className="h-8 gap-1 rounded-xl px-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                            aria-label="Repayment Schedule"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            <span>EMI</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() =>
                              router.push(
                                `/dashboard/loans/${encodeURIComponent(loan.id)}/applicant`,
                              )
                            }
                            className="h-8 gap-1 rounded-xl px-2 text-xs font-medium text-primary hover:bg-primary/10 cursor-pointer"
                            aria-label="Full Applicant Credit Profile"
                          >
                            <UserSearch className="h-3.5 w-3.5" />
                            <span>Profile</span>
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
              applications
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

      {/* Loan Details & Admin Decision Modal */}
      <AdminLoanDecisionModal
        loan={selectedLoan}
        onClose={() => setSelectedLoan(null)}
        onSuccess={() => refetch()}
      />

      {/* Repayment Schedule Modal */}
      <LoanScheduleModal
        loan={scheduleLoan}
        transactions={txnsData?.data ?? []}
        isLoadingTransactions={isFetchingTransactions}
        isTransactionsError={isTransactionsError}
        isOpen={Boolean(scheduleLoan)}
        onClose={() => setScheduleLoan(null)}
      />
    </div>
  );
}
