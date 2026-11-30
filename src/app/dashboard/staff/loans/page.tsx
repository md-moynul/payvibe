"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  Chip,
  Spinner,
  toast,
} from "@heroui/react";
import {
  CheckCircle2,
  Clock,
  FileSearch,
  Landmark,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import LoansTable from "@/components/loan/LoansTable";
import StaffLoanReviewModal from "@/components/loan/StaffLoanReviewModal";
import {
  useGetLoansQuery,
  useReviewLoanMutation,
} from "@/redux/features/loan/loan.api";
import type { ILoan } from "@/types/loan.type";

const STATUS_OPTIONS = [
  "ALL",
  "Pending",
  "Under Review",
  "Active",
  "Completed",
  "Rejected",
] as const;

export default function StaffLoansPage() {
  const router = useRouter();
  const [selectedLoan, setSelectedLoan] = useState<ILoan | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const { data, isLoading, isError, refetch } = useGetLoansQuery();
  const [reviewLoan, { isLoading: isSubmitting }] = useReviewLoanMutation();

  const loans = useMemo<ILoan[]>(() => data?.data ?? [], [data]);

  const pendingCount = useMemo(
    () => loans.filter((l) => l.status === "Pending").length,
    [loans],
  );
  const underReviewCount = useMemo(
    () => loans.filter((l) => l.status === "Under Review").length,
    [loans],
  );
  const activeOrApprovedCount = useMemo(
    () =>
      loans.filter(
        (l) =>
          l.status === "Active" ||
          l.status === "Approved" ||
          l.status === "Completed",
      ).length,
    [loans],
  );
  const rejectedCount = useMemo(
    () => loans.filter((l) => l.status === "Rejected").length,
    [loans],
  );

  const filteredLoans = useMemo(() => {
    return loans.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = (l.customerName || "").toLowerCase().includes(q);
        const matchEmail = (l.customerEmail || "").toLowerCase().includes(q);
        const matchType = (l.loanType || "").toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchType) return false;
      }
      return true;
    });
  }, [loans, statusFilter, search]);

  const handleForwardToAdmin = async ({
    id,
    staffNotes,
    status,
  }: {
    id: string;
    staffNotes: string;
    status: "Under Review";
  }) => {
    try {
      const result = await reviewLoan({
        id,
        staffNotes,
        status,
      }).unwrap();

      toast.success(
        result?.message || "Loan forwarded to Admin for approval.",
      );
      setSelectedLoan(null);
    } catch (error: unknown) {
      const message =
        (error as { data?: { message?: string } })?.data?.message ||
        "Failed to forward loan application.";
      toast.danger(message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="font-semibold bg-[var(--primary-soft)] text-[var(--primary)]"
            >
              Staff Portal
            </Chip>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Loan Assistance &amp; Review
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Inspect applicant profiles, add internal verification notes, and
            forward eligible applications for Admin decision.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onPress={() => refetch()}
          isDisabled={isLoading}
          className="gap-2 rounded-xl border-[var(--border)] font-semibold h-10 px-4 shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Loan Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Pending Review
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums truncate">
                {pendingCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Awaiting staff notes
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Under Review
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--primary)] tabular-nums truncate">
                {underReviewCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Forwarded to Admin
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Approved / Active
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {activeOrApprovedCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Disbursed &amp; active
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Rejected
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums truncate">
                {rejectedCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Declined by Admin
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Search & Status Filters */}
      <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicant name, email, or loan type..."
              className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg-app)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const active = statusFilter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatusFilter(opt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#635BFF] text-white shadow-xs"
                      : "bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt === "ALL" ? "All Loans" : opt}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Loans Table — strictly Staff RBAC (canAssistLoan only, no Admin approve/reject) */}
      {isLoading ? (
        <Card className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <Spinner size="md" color="accent" />
          <span className="text-sm text-[var(--text-muted)]">
            Loading loan applications...
          </span>
        </Card>
      ) : isError ? (
        <Alert status="danger" className="rounded-2xl">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load loan applications</AlertTitle>
            <AlertDescription>
              Please verify your Bank Staff session permissions and try again.
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : filteredLoans.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No matching loan applications
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing your search or selecting another status filter.
          </p>
        </Card>
      ) : (
        <LoansTable
          loans={filteredLoans}
          showCustomerInfo
          canAssistLoan
          isProcessing={isSubmitting}
          onViewUserInfo={(loan) =>
            router.push(
              `/dashboard/loans/${encodeURIComponent(loan.id)}/applicant`,
            )
          }
          onReviewLoan={(loan) => setSelectedLoan(loan)}
          headerVariant="primary"
        />
      )}

      <StaffLoanReviewModal
        loan={selectedLoan}
        isSubmitting={isSubmitting}
        onClose={() => setSelectedLoan(null)}
        onForwardToAdmin={handleForwardToAdmin}
      />
    </div>
  );
}
