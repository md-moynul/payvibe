"use client";

import { useState } from "react";
import { Button, toast } from "@heroui/react";
import type { IStaff, TStaffSortBy, TStaffStatus } from "@/types/staff.type";
import StaffHeader from "./StaffHeader";
import StaffStatsGrid from "./StaffStatsGrid";
import StaffFilters from "./StaffFilters";
import StaffTable from "./StaffTable";
import StaffFormModal from "./StaffFormModal";
import StaffDetailsModal from "./StaffDetailsModal";
import {
  useGetStaffListQuery,
  useUpdateStaffMutation,
} from "@/redux/features/staff";
import { useAppSelector } from "@/redux/hook";
import { selectUserRole } from "@/redux/features/auth";
import { getRoleAccess } from "@/lib/role.helper";

const PAGE_LIMIT = 10;

function getPageNumbers(
  current: number,
  total: number,
): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default function StaffView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<TStaffSortBy>("newest");
  const [statusFilter, setStatusFilter] = useState<TStaffStatus | "all">("all");
  const [page, setPage] = useState(1);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<IStaff | null>(null);
  const [viewingStaff, setViewingStaff] = useState<IStaff | null>(null);
  const [staffToSuspend, setStaffToSuspend] = useState<IStaff | null>(null);

  const rawRole = useAppSelector(selectUserRole);
  const { canManageStaff } = getRoleAccess(rawRole);

  // Full list (legacy response) powers the metrics grid so totals stay accurate.
  const { data: fullData, isLoading: isStatsLoading } = useGetStaffListQuery();

  // Paginated, server-filtered list powers the table.
  const { data: pagedData, isLoading, isError, refetch, isFetching } =
    useGetStaffListQuery({
      search: searchQuery,
      status: statusFilter,
      sortBy,
      page,
      limit: PAGE_LIMIT,
    });

  const [updateStaff, { isLoading: isUpdatingStaff }] =
    useUpdateStaffMutation();

  const staffList = pagedData?.data ?? [];
  const statsList = fullData?.data ?? [];

  // Safely resolve pagination metadata (fall back to the current page data).
  const meta = pagedData && "meta" in pagedData ? pagedData.meta : undefined;
  const total =
    typeof meta?.total === "number" && meta.total >= 0
      ? meta.total
      : staffList.length;
  const totalPages =
    typeof meta?.totalPages === "number" && meta.totalPages >= 0
      ? meta.totalPages
      : Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const currentPage =
    typeof meta?.page === "number" && meta.page >= 1 ? meta.page : page;
  const effectiveLimit =
    typeof meta?.limit === "number" && meta.limit > 0
      ? meta.limit
      : PAGE_LIMIT;

  const startItem = total === 0 ? 0 : (currentPage - 1) * effectiveLimit + 1;
  const endItem = Math.min(currentPage * effectiveLimit, total);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== "all" ||
    sortBy !== "newest" ||
    page !== 1;

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const handleStatusChange = (value: TStaffStatus | "all") => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleSortChange = (value: TStaffSortBy) => {
    setSortBy(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSortBy("newest");
    setPage(1);
  };

  const handleOpenCreateModal = () => {
    setEditingStaff(null);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setEditingStaff(null);
  };

  const handleViewStaff = (staff: IStaff) => {
    setViewingStaff(staff);
  };

  const handleEditStaff = (staff: IStaff) => {
    setViewingStaff(null);
    setEditingStaff(staff);
    setIsFormModalOpen(true);
  };

  const performStatusUpdate = async (staff: IStaff, nextStatus: TStaffStatus) => {
    if (isUpdatingStaff) return;

    try {
      await updateStaff({
        id: staff.id,
        status: nextStatus,
      }).unwrap();

      toast.success(
        nextStatus === "Suspended"
          ? "Staff suspended successfully"
          : "Staff activated successfully",
      );
      await refetch();
    } catch (error) {
      console.error("Failed to update staff status:", error);
      toast.danger("Failed to update staff status");
    }
  };

  const handleToggleStaffStatus = (staff: IStaff) => {
    if (isUpdatingStaff) return;

    // Suspend is destructive -> require confirmation. Activate is direct.
    if (staff.status === "Active") {
      setStaffToSuspend(staff);
      return;
    }

    void performStatusUpdate(staff, "Active");
  };

  const handleConfirmSuspend = async () => {
    if (!staffToSuspend || isUpdatingStaff) return;
    await performStatusUpdate(staffToSuspend, "Suspended");
    setStaffToSuspend(null);
  };

  const handleCancelSuspend = () => {
    if (isUpdatingStaff) return;
    setStaffToSuspend(null);
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* 1. Page Header */}
      <StaffHeader
        onOpenCreateModal={handleOpenCreateModal}
        onRefresh={() => refetch()}
        isLoading={isLoading}
        canManageStaff={canManageStaff}
      />

      {/* 2. Modern 4-Card Metrics Grid */}
      <StaffStatsGrid staffList={statsList} isLoading={isStatsLoading} />

      {/* 3. Dedicated Compact Filter Bar */}
      <StaffFilters
        search={searchQuery}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        onSortChange={handleSortChange}
        statusFilter={statusFilter}
        onStatusChange={handleStatusChange}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        filteredCount={total}
      />

      {/* 4. Staff Data Table */}
      {isError ? (
        <div className="rounded-2xl border border-error/20 bg-error/10 p-6 text-center text-sm text-error">
          Failed to load bank staff. Please verify session permissions.
        </div>
      ) : (
        <StaffTable
          staffList={staffList}
          isLoading={isLoading}
          onViewStaff={handleViewStaff}
          onEditStaff={handleEditStaff}
          onToggleStaffStatus={handleToggleStaffStatus}
          isUpdatingStatus={isUpdatingStaff}
          onResetFilters={handleResetFilters}
        />
      )}

      {/* 5. Server-side Pagination Controls */}
      {!isError && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-semibold text-foreground">
              {startItem}–{endItem}
            </span>{" "}
            of <span className="font-semibold text-foreground">{total}</span>{" "}
            staff
          </p>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              isDisabled={currentPage <= 1 || isFetching}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 text-xs font-medium"
            >
              Prev
            </Button>
            {pageNumbers.map((pn, idx) =>
              typeof pn === "string" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1 text-xs text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <Button
                  key={pn}
                  size="sm"
                  variant={pn === currentPage ? "primary" : "outline"}
                  isDisabled={isFetching}
                  onPress={() => setPage(pn)}
                  className="h-8 min-w-8 px-2 text-xs font-medium"
                >
                  {pn}
                </Button>
              ),
            )}
            <Button
              size="sm"
              variant="outline"
              isDisabled={currentPage >= totalPages || isFetching}
              onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5 text-xs font-medium"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <StaffFormModal
        isOpen={isFormModalOpen}
        editingStaff={editingStaff}
        onClose={handleCloseFormModal}
      />

      <StaffDetailsModal
        staff={viewingStaff}
        onClose={() => setViewingStaff(null)}
        onOpenEdit={canManageStaff ? handleEditStaff : undefined}
      />

      {/* Suspend Confirmation Dialog */}
      {staffToSuspend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-foreground">
                Suspend staff member?
              </h2>
              <p className="text-sm text-muted-foreground">
                Are you sure you want to suspend{" "}
                <span className="font-semibold text-foreground">
                  {staffToSuspend.name}
                </span>
                ? They will lose access to the staff dashboard until
                reactivated.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onPress={handleCancelSuspend}
                isDisabled={isUpdatingStaff}
                className="font-medium"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onPress={handleConfirmSuspend}
                isDisabled={isUpdatingStaff}
                className="font-medium"
              >
                {isUpdatingStaff ? "Suspending..." : "Confirm Suspend"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}