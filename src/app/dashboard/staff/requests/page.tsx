"use client";

import React, { useMemo, useState } from "react";
import {
  Card,
  Button,
  Spinner,
  Alert,
  AlertIndicator,
  AlertContent,
  AlertTitle,
  AlertDescription,
  toast,
} from "@heroui/react";
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
} from "lucide-react";
import RequestHeader from "@/components/request/RequestHeader";
import RequestFilters from "@/components/request/RequestFilters";
import RequestsTable from "@/components/request/RequestsTable";
import RejectRequestModal from "@/components/request/RejectRequestModal";
import RequestDetailsModal from "@/components/staff/RequestDetailsModal";
import {
  useGetRequestsQuery,
  useDecideRequestMutation,
} from "@/redux/features/request/request.api";
import type { IDepositWithdrawalRequest } from "@/types/request.type";

const ITEMS_PER_PAGE = 10;

export default function StaffRequestsPage() {
  const [requestToReject, setRequestToReject] =
    useState<IDepositWithdrawalRequest | null>(null);
  const [selectedRequest, setSelectedRequest] =
    useState<IDepositWithdrawalRequest | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useGetRequestsQuery();
  const [decideRequest, { isLoading: isDeciding }] = useDecideRequestMutation();

  const requests = useMemo(() => data?.data ?? [], [data]);

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === "Pending").length,
    [requests],
  );
  const approvedCount = useMemo(
    () => requests.filter((r) => r.status === "Approved").length,
    [requests],
  );
  const rejectedCount = useMemo(
    () => requests.filter((r) => r.status === "Rejected").length,
    [requests],
  );
  const depositCount = useMemo(
    () => requests.filter((r) => r.type === "Deposit").length,
    [requests],
  );
  const withdrawalCount = useMemo(
    () => requests.filter((r) => r.type === "Withdrawal").length,
    [requests],
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (typeFilter !== "ALL" && r.type !== typeFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = (r.customerName || "").toLowerCase().includes(q);
        const matchEmail = (r.customerEmail || "").toLowerCase().includes(q);
        const matchAcc = (r.accountNumber || "").toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchAcc) return false;
      }
      return true;
    });
  }, [requests, typeFilter, statusFilter, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedRequests = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRequests.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRequests, safePage]);

  const hasActiveFilters =
    Boolean(search) || typeFilter !== "ALL" || statusFilter !== "ALL";

  const handleResetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const handleApprove = async (item: IDepositWithdrawalRequest) => {
    if (isDeciding) return;
    try {
      const res = await decideRequest({
        id: item.id,
        status: "Approved",
      }).unwrap();
      toast.success(res.message || `${item.type} request approved.`);
      await refetch();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to approve request.";
      toast.danger(message);
    }
  };

  const handleConfirmReject = async ({
    id,
    rejectionReason,
  }: {
    id: string;
    rejectionReason: string;
  }) => {
    if (isDeciding) return;
    try {
      const res = await decideRequest({
        id,
        status: "Rejected",
        rejectionReason,
      }).unwrap();
      toast.success(res.message || "Request rejected.");
      setRequestToReject(null);
      await refetch();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to reject request.";
      toast.danger(message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <RequestHeader
            title="Deposit & Withdrawal Requests"
            subtitle="Review customer funding requests, inspect account details, and approve or reject."
            portalBadge="Staff Portal"
            pendingCount={pendingCount}
          />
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

      {/* Operational Summary Grid (Pending, Approved, Rejected, Deposit/Withdrawal Split) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Pending Verification
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums truncate">
                {pendingCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Awaiting staff review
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
                Approved Requests
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {approvedCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Credited or debited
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
                Rejected Requests
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums truncate">
                {rejectedCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                Declined with reason
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <ArrowUpDown className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-[var(--text-muted)] truncate">
                Requests Split
              </span>
              <span className="block text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
                {depositCount + withdrawalCount}
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{depositCount} dep</span>
                {" • "}
                <span className="font-semibold text-blue-600 dark:text-blue-400">{withdrawalCount} wdr</span>
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Search & Filter Controls */}
      <RequestFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        typeFilter={typeFilter}
        onTypeChange={(val) => {
          setTypeFilter(val);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onStatusChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        filteredCount={filteredRequests.length}
      />

      {/* Requests Table */}
      {isLoading ? (
        <Card className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center shadow-xs">
          <Spinner size="md" color="accent" />
          <span className="text-sm text-[var(--text-muted)]">
            Loading requests...
          </span>
        </Card>
      ) : isError ? (
        <Alert status="danger" className="rounded-2xl">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load requests</AlertTitle>
            <AlertDescription>
              Please verify your Bank Staff session permissions and try again.
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : (
        <div className="space-y-4">
          <RequestsTable
            requests={paginatedRequests}
            showCustomer
            canDecide
            isProcessing={isDeciding}
            onViewDetails={(item) => setSelectedRequest(item)}
            onApprove={handleApprove}
            onReject={(item) => setRequestToReject(item)}
            headerVariant="primary"
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
              <span className="text-[var(--text-muted)]">
                Page <strong className="text-[var(--text-primary)]">{safePage}</strong> of{" "}
                <strong className="text-[var(--text-primary)]">{totalPages}</strong> (
                {filteredRequests.length} requests)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={safePage <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg font-medium"
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={safePage >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg font-medium"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Details Modal */}
      <RequestDetailsModal
        requestItem={selectedRequest}
        isProcessing={isDeciding}
        onClose={() => setSelectedRequest(null)}
        onApprove={handleApprove}
        onReject={(item) => setRequestToReject(item)}
      />

      {/* Reject Modal */}
      <RejectRequestModal
        requestItem={requestToReject}
        isSubmitting={isDeciding}
        onClose={() => setRequestToReject(null)}
        onConfirmReject={handleConfirmReject}
      />
    </div>
  );
}
