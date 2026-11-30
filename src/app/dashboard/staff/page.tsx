"use client";

import React, { useMemo } from "react";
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
} from "@heroui/react";
import { Briefcase, RefreshCw } from "lucide-react";
import StaffOverviewStatsGrid from "@/components/staff/StaffOverviewStatsGrid";
import StaffQuickActionsGrid from "@/components/staff/StaffQuickActionsGrid";
import StaffPendingRequestsWidget from "@/components/staff/StaffPendingRequestsWidget";
import StaffRecentActivityWidget from "@/components/staff/StaffRecentActivityWidget";
import { useAppSelector } from "@/redux/hook";
import { selectCurrentUser } from "@/redux/features/auth";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import { useGetRequestsQuery } from "@/redux/features/request/request.api";
import { useGetLoansQuery } from "@/redux/features/loan/loan.api";

export default function StaffDashboardPage() {
  const user = useAppSelector(selectCurrentUser);

  const {
    data: txnsData,
    isLoading: txnsLoading,
    isError: txnsError,
    refetch: refetchTxns,
  } = useGetTransactionsQuery({
    page: 1,
    limit: 10,
  });

  const {
    data: requestsData,
    isLoading: requestsLoading,
    isError: requestsError,
    refetch: refetchRequests,
  } = useGetRequestsQuery();

  const {
    data: loansData,
    isLoading: loansLoading,
    isError: loansError,
    refetch: refetchLoans,
  } = useGetLoansQuery();

  const transactions = useMemo(() => txnsData?.data ?? [], [txnsData]);
  const requests = useMemo(() => requestsData?.data ?? [], [requestsData]);
  const loans = useMemo(() => loansData?.data ?? [], [loansData]);

  const pendingRequestsCount = useMemo(
    () => requests.filter((r) => r.status === "Pending").length,
    [requests],
  );

  const approvedRequestsCount = useMemo(
    () => requests.filter((r) => r.status === "Approved").length,
    [requests],
  );

  const rejectedRequestsCount = useMemo(
    () => requests.filter((r) => r.status === "Rejected").length,
    [requests],
  );

  const reviewLoansCount = useMemo(
    () =>
      loans.filter(
        (l) => l.status === "Pending" || l.status === "Under Review",
      ).length,
    [loans],
  );

  const flaggedTxnsCount = useMemo(
    () =>
      transactions.filter((t) => Boolean(t.flagged || t.status === "Flagged"))
        .length,
    [transactions],
  );

  const isLoading = txnsLoading || requestsLoading || loansLoading;
  const hasError = txnsError || requestsError || loansError;

  const handleRefreshAll = () => {
    refetchTxns();
    refetchRequests();
    refetchLoans();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header / Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="font-semibold bg-[var(--primary-soft)] text-[var(--primary)]"
            >
              <Briefcase className="mr-1 h-3.5 w-3.5 inline" aria-hidden="true" />
              Bank Staff Portal
            </Chip>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Welcome back{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Oversee deposit/withdrawal approvals, loan application reviews,
            customer onboarding, and transaction monitoring.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onPress={handleRefreshAll}
          isDisabled={isLoading}
          className="gap-2 rounded-xl border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] font-semibold h-10 px-4 shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh Data</span>
        </Button>
      </div>

      {hasError && (
        <Alert status="danger" className="rounded-2xl">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Some operational metrics failed to load</AlertTitle>
            <AlertDescription>
              Verify your Bank Staff session and click Refresh Data to retry.
            </AlertDescription>
          </AlertContent>
        </Alert>
      )}

      {/* KPI Summary Cards */}
      {isLoading ? (
        <Card className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10">
          <Spinner size="md" color="accent" />
        </Card>
      ) : (
        <StaffOverviewStatsGrid
          pendingRequestsCount={pendingRequestsCount}
          approvedRequestsCount={approvedRequestsCount}
          rejectedRequestsCount={rejectedRequestsCount}
          reviewLoansCount={reviewLoansCount}
          recentTransactionsCount={
            txnsData?.pagination?.total ?? transactions.length
          }
          flaggedTxnsCount={flaggedTxnsCount}
        />
      )}

      {/* Quick Navigation Across Staff Modules */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Staff Modules
        </h2>
        <StaffQuickActionsGrid />
      </div>

      {/* Live Operational Queues */}
      {!isLoading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StaffPendingRequestsWidget requests={requests} />
          <StaffRecentActivityWidget transactions={transactions} />
        </div>
      )}
    </div>
  );
}
