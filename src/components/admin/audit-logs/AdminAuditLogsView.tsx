"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  CardContent,
  Chip,
  Modal,
} from "@heroui/react";
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Filter,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Snowflake,
  X,
} from "lucide-react";
import type { IAuditLog } from "@/types/audit.type";
import { useGetAdminAuditLogsQuery } from "@/redux/features/admin/admin.api";

const ACTION_OPTIONS = [
  { label: "All Actions", value: "ALL" },
  { label: "Account Freeze", value: "ACCOUNT_FREEZE" },
  { label: "Account Unfreeze", value: "ACCOUNT_UNFREEZE" },
  { label: "Limit Update", value: "ACCOUNT_LIMIT_UPDATE" },
  { label: "Status Update", value: "ACCOUNT_STATUS_UPDATE" },
];

const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Oldest First", value: "oldest" },
];

const PAGE_SIZE = 10;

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
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

function getEndpointErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("data" in error)) return;
  const data = error.data;
  if (!data || typeof data !== "object" || !("message" in data)) return;
  return typeof data.message === "string" ? data.message : undefined;
}

function isAuthorizationError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("status" in error)) return false;
  return error.status === 401 || error.status === 403;
}

function getActionBadge(action: string) {
  switch (action) {
    case "ACCOUNT_FREEZE":
      return { label: "Account Freeze", color: "warning" as const };
    case "ACCOUNT_UNFREEZE":
      return { label: "Account Unfreeze", color: "success" as const };
    case "ACCOUNT_LIMIT_UPDATE":
      return { label: "Limit Update", color: "accent" as const };
    default:
      return { label: action.replace(/_/g, " "), color: "default" as const };
  }
}

function summarizeValues(values: Record<string, unknown>) {
  const entries = Object.entries(values || {});
  if (entries.length === 0) return "—";
  return entries
    .map(([k, v]) => `${k}: ${typeof v === "number" ? `৳${v.toLocaleString("en-BD")}` : String(v)}`)
    .join(", ");
}

export default function AdminAuditLogsView() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [action, setAction] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<IAuditLog | null>(null);

  useEffect(() => {
    const nextSearch = search.trim();
    if (nextSearch === debouncedSearch) return;

    const timeout = setTimeout(() => {
      setDebouncedSearch(nextSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, debouncedSearch]);

  const { currentData, error, isFetching, isError, refetch } =
    useGetAdminAuditLogsQuery({
      search: debouncedSearch || undefined,
      action: action !== "ALL" ? action : undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    });

  const endpointErrorMessage = getEndpointErrorMessage(error);
  const authorizationError = isAuthorizationError(error);
  const isPending = isFetching && !currentData;
  const logs = useMemo<IAuditLog[]>(
    () => currentData?.data ?? [],
    [currentData],
  );
  const summary = currentData?.summary ?? {
    totalEvents: 0,
    freezeEvents: 0,
    unfreezeEvents: 0,
    limitEvents: 0,
  };
  const pagination = currentData?.pagination ?? {
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    action !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    sort !== "newest";
  const hasAuditFilters =
    Boolean(search.trim()) ||
    action !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setAction("ALL");
    setFromDate("");
    setToDate("");
    setSort("newest");
    setPage(1);
  };

  const kpiCards = [
    {
      label: "Total Audit Events",
      value: summary.totalEvents.toLocaleString("en-BD"),
      subtext: "Append-only governance log",
      icon: FileText,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Account Freezes",
      value: summary.freezeEvents.toLocaleString("en-BD"),
      subtext: "Accounts frozen by Admin",
      icon: Snowflake,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Account Unfreezes",
      value: summary.unfreezeEvents.toLocaleString("en-BD"),
      subtext: "Accounts restored to Active",
      icon: CheckCircle2,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Limit Adjustments",
      value: summary.limitEvents.toLocaleString("en-BD"),
      subtext: "Daily, single & min balance",
      icon: Sliders,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Governance Audit Logs
            </h1>
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="gap-1 font-semibold text-[11px]"
            >
              <Lock className="h-3 w-3" />
              <span>Append-Only Trail</span>
            </Chip>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Immutable record of administrative account freezes, unfreezes, and
            transaction limit adjustments.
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

      {/* KPI Cards */}
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm"
            >
              <CardContent className="flex flex-row items-center gap-3.5 p-0 animate-pulse">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-muted/60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 rounded bg-muted/60" />
                  <div className="h-6 w-16 rounded bg-muted/80" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : currentData ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
      ) : null}

      {/* Error State */}
      {isError && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load governance audit logs</AlertTitle>
            <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>
                {endpointErrorMessage || "Unable to load governance audit logs."}
                {authorizationError &&
                  " Please verify your Admin session authorization and try again."}
              </span>
              <Button size="sm" variant="outline" onPress={() => refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </AlertContent>
        </Alert>
      )}

      {/* Filter Toolbar */}
      <Card className="rounded-2xl border border-(--border) bg-(--surface) p-2.5 sm:p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Filter className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-card animate-pulse" />
            )}
          </div>

          <div className="relative min-w-52.5 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Admin actor, target account, action, or reason..."
              className="h-10 w-full rounded-xl border border-(--border) bg-background pl-9 pr-8 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground/70 hover:border-border focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by governance action"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="h-10 rounded-xl border border-(--border) bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-[#635BFF]"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="h-10 rounded-xl border border-(--border) bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-[#635BFF]"
            />
          </div>
          <span className="text-[11px] text-muted-foreground">
            Timestamps and date filters use UTC
          </span>

          <div className="relative w-full sm:w-36 shrink-0">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort audit logs"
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

      {/* Audit Logs Table */}
      {isPending ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : isError ? null : !currentData ? null : logs.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {hasAuditFilters
              ? "No audit events match these filters"
              : "No governance audit events recorded yet"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {hasAuditFilters
              ? "Try adjusting your search, action, or date range."
              : "Admin account freeze, unfreeze, and limit adjustments will appear here automatically."}
          </p>
          {hasAuditFilters && (
            <Button
              size="sm"
              variant="outline"
              onPress={handleResetFilters}
              className="mt-4"
            >
              Clear filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Admin Actor
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Action
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Target Resource
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Previous → New Values
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Reason
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Timestamp
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {logs.map((log) => {
                  const badge = getActionBadge(log.action);
                  return (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-semibold text-foreground">
                          {log.actorName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {log.actorEmail || log.actorId}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="soft"
                          color={badge.color}
                          className="font-semibold text-[11px]"
                        >
                          {badge.label}
                        </Chip>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-foreground">
                          {log.targetLabel || log.targetId}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs max-w-65">
                        <p className="text-muted-foreground truncate">
                          Prev: {summarizeValues(log.previousValues)}
                        </p>
                        <p className="font-semibold text-foreground truncate">
                          New: {summarizeValues(log.newValues)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-45 truncate">
                        {log.reason || "—"}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(log.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onPress={() => setSelectedLog(log)}
                          className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-medium cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Details</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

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
              events
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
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
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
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

      {/* Read-Only Audit Event Detail Modal */}
      {selectedLog && !authorizationError && (
        <Modal.Backdrop
          isOpen
          isDismissable
          onOpenChange={(open) => {
            if (!open) setSelectedLog(null);
          }}
          className="bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-labelledby="admin-audit-details-title"
              className="w-full max-w-lg rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-xs"
            >
            <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h2
                  id="admin-audit-details-title"
                  className="text-base font-bold text-foreground"
                >
                  Governance Audit Event
                </h2>
                <p className="font-mono text-[11px] text-muted-foreground">
                  Event ID: {selectedLog.id}
                </p>
              </div>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                onPress={() => setSelectedLog(null)}
                aria-label="Close audit detail"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/15 p-3">
                <dt className="text-muted-foreground">Admin Actor</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {selectedLog.actorName}
                </dd>
                <dd className="text-[11px] text-muted-foreground">
                  {selectedLog.actorEmail}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/15 p-3">
                <dt className="text-muted-foreground">Timestamp</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {formatDateTime(selectedLog.createdAt)}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/15 p-3">
                <dt className="text-muted-foreground">Target Resource</dt>
                <dd className="mt-1 font-mono font-semibold text-foreground">
                  {selectedLog.targetLabel}
                </dd>
                <dd className="font-mono text-[11px] text-muted-foreground">
                  ID: {selectedLog.targetId}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/15 p-3">
                <dt className="text-muted-foreground">Action</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {getActionBadge(selectedLog.action).label}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/10 p-3">
                <p className="font-semibold text-muted-foreground mb-1">
                  Previous Values
                </p>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-foreground">
                  {JSON.stringify(selectedLog.previousValues, null, 2)}
                </pre>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/10 p-3">
                <p className="font-semibold text-muted-foreground mb-1">
                  New Values
                </p>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-foreground">
                  {JSON.stringify(selectedLog.newValues, null, 2)}
                </pre>
              </div>
            </div>

            {selectedLog.reason && (
              <div className="rounded-xl border border-border/60 bg-muted/10 p-3">
                <p className="font-semibold text-muted-foreground mb-1">
                  Reason
                </p>
                <p className="text-foreground">{selectedLog.reason}</p>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-border/60">
              <Button
                size="sm"
                variant="outline"
                onPress={() => setSelectedLog(null)}
                className="cursor-pointer"
              >
                Close
              </Button>
            </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </div>
  );
}
