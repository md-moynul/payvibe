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
  toast,
} from "@heroui/react";
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Landmark,
  Mail,
  Phone,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { ICustomer, TCustomerStatus } from "@/types/customer.type";
import {
  useGetCustomersQuery,
  useUpdateCustomerKycMutation,
} from "@/redux/features/customer";
import RegisterCustomerModal from "@/components/customer/RegisterCustomerModal";
import CreateAccountModal from "@/components/account/CreateAccountModal";
import AdminCustomerDetailsModal from "./AdminCustomerDetailsModal";

const SORT_OPTIONS = [
  { label: "Newest Joined", value: "newest" },
  { label: "Oldest Joined", value: "oldest" },
  { label: "Balance: High to Low", value: "balance-high" },
  { label: "Balance: Low to High", value: "balance-low" },
  { label: "Name: A to Z", value: "name-asc" },
];

const KYC_STATUS_OPTIONS = [
  { label: "All KYC Statuses", value: "ALL" },
  { label: "Verified", value: "Verified" },
  { label: "Pending", value: "Pending" },
  { label: "Rejected", value: "Rejected" },
];

const PROFILE_STATUS_OPTIONS = [
  { label: "All Profile Statuses", value: "ALL" },
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
  { label: "Flagged", value: "Flagged" },
];

const PAGE_SIZE = 10;

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function getProfileStatusColor(status: TCustomerStatus) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Flagged":
      return "warning" as const;
    case "Inactive":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

export default function AdminCustomersOverview() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [kycStatus, setKycStatus] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [detailsCustomerId, setDetailsCustomerId] = useState<string | null>(
    null,
  );
  const [pendingKycApprovalId, setPendingKycApprovalId] = useState<
    string | null
  >(null);
  const [accountCustomer, setAccountCustomer] = useState<ICustomer | null>(
    null,
  );

  useEffect(() => {
    const nextSearch = search.trim();
    if (nextSearch === debouncedSearch) return;

    const timeout = setTimeout(() => {
      setDebouncedSearch(nextSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, debouncedSearch]);

  const { currentData, isLoading, isFetching, isError, refetch } =
    useGetCustomersQuery({
      search: debouncedSearch || undefined,
      kycStatus: kycStatus !== "ALL" ? kycStatus : undefined,
      status: status !== "ALL" ? status : undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    });

  const {
    currentData: selectedCustomerData,
    refetch: refetchSelectedCustomer,
  } = useGetCustomersQuery(
    { search: detailsCustomerId ?? undefined, page: 1, limit: 1 },
    { skip: !detailsCustomerId },
  );

  const [updateCustomerKyc, { isLoading: isUpdatingKyc }] =
    useUpdateCustomerKycMutation();

  const customers = useMemo<ICustomer[]>(
    () => currentData?.data ?? [],
    [currentData],
  );
  const detailsCustomer =
    selectedCustomerData?.data.find(
      (customer) => customer.id === detailsCustomerId,
    ) ??
    currentData?.data.find((customer) => customer.id === detailsCustomerId) ??
    null;
  const summary = currentData?.summary ?? {
    totalCustomers: customers.length,
    activeCustomers: customers.filter((c) => c.status === "Active").length,
    verifiedCustomers: customers.filter((c) => c.kycVerified).length,
    pendingKyc: customers.filter(
      (c) => !c.kycVerified && c.kycStatus !== "Rejected",
    ).length,
    rejectedKyc: customers.filter((c) => c.kycStatus === "Rejected").length,
  };

  const pagination = currentData?.pagination ?? {
    total: customers.length,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    kycStatus !== "ALL" ||
    status !== "ALL" ||
    sort !== "newest";

  const handleResetFilters = () => {
    setDetailsCustomerId(null);
    setSearch("");
    setKycStatus("ALL");
    setStatus("ALL");
    setSort("newest");
    setPage(1);
  };

  const handleQuickApproveKyc = async (customer: ICustomer) => {
    if (isUpdatingKyc) return;
    setPendingKycApprovalId(customer.id);
    try {
      await updateCustomerKyc({
        id: customer.id,
        expectedKycVersion: customer.kycVersion ?? 0,
        kycVerified: true,
        kycStatus: "Verified",
      }).unwrap();
      toast.success(`KYC verified for ${customer.name}.`);
      await refetch();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to approve customer KYC.";
      if (
        err &&
        typeof err === "object" &&
        "status" in err &&
        err.status === 409
      ) {
        await refetch();
        toast.danger(`${msg} The customer list has been refreshed.`);
        return;
      }
      toast.danger(msg);
    } finally {
      setPendingKycApprovalId(null);
    }
  };

  const kpiCards = [
    {
      label: "Total Customers",
      value: summary.totalCustomers.toLocaleString("en-BD"),
      subtext: "Registered customer profiles",
      icon: Users,
      badgeClass: "bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B85FF]",
    },
    {
      label: "Active Customers",
      value: summary.activeCustomers.toLocaleString("en-BD"),
      subtext: "Active profile status",
      icon: UserCheck,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Pending KYC",
      value: summary.pendingKyc.toLocaleString("en-BD"),
      subtext: "Awaiting Admin review",
      icon: ShieldAlert,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Verified Customers",
      value: summary.verifiedCustomers.toLocaleString("en-BD"),
      subtext: "KYC approved profiles",
      icon: ShieldCheck,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Rejected KYC",
      value: summary.rejectedKyc.toLocaleString("en-BD"),
      subtext: "Requires resubmission",
      icon: ShieldX,
      badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Customer &amp; KYC Management
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review customer profiles, approve or reject KYC verification, and
            manage account onboarding.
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
            onPress={() => setIsRegisterOpen(true)}
            className="gap-1.5 font-semibold cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register Customer</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      {isLoading || (isFetching && !currentData) ? (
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
                  <div className="h-6 w-16 rounded bg-muted/80" />
                  <div className="h-2.5 w-28 rounded bg-muted/50" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : currentData ? (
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
      ) : null}

      {/* Error State */}
      {isError && (
        <Alert status="danger">
          <AlertIndicator />
          <AlertContent>
            <AlertTitle>Failed to load customer records</AlertTitle>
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
          {/* Filter Icon Anchor */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Filter className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-card animate-pulse" />
            )}
          </div>

          {/* Search Input */}
          <div className="relative min-w-52.5 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <label htmlFor="admin-customer-search" className="sr-only">
              Search customers
            </label>
            <input
              id="admin-customer-search"
              type="text"
              value={search}
              onChange={(e) => {
                setDetailsCustomerId(null);
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, phone, or account number..."
              className="h-10 w-full rounded-xl border border-(--border) bg-background pl-9 pr-8 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground/70 hover:border-border focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setDetailsCustomerId(null);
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

          {/* KYC Status Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={kycStatus}
              onChange={(e) => {
                setDetailsCustomerId(null);
                setKycStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by KYC status"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {KYC_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Profile Status Filter */}
          <div className="relative w-full sm:w-44 shrink-0">
            <select
              value={status}
              onChange={(e) => {
                setDetailsCustomerId(null);
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by profile status"
              className="h-10 w-full appearance-none rounded-xl border border-(--border) bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-[#635BFF] focus:ring-1 focus:ring-[#635BFF] cursor-pointer"
            >
              {PROFILE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          </div>

          {/* Sort Selector */}
          <div className="relative w-full sm:w-44 shrink-0">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => {
                setDetailsCustomerId(null);
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort customers"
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

      {/* Customer Management Table */}
      {isLoading || (isFetching && !currentData) ? (
        <Card className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-muted/40 animate-pulse"
            />
          ))}
        </Card>
      ) : !currentData ? null : customers.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-(--border) bg-(--surface) p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Users className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No customers match your filters
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search query or adjusting the KYC and profile
            status filters.
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Customer
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Contact
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    Profile Status
                  </th>
                  <th className="px-4 py-3.5 text-center text-white whitespace-nowrap">
                    KYC Status
                  </th>
                  <th className="px-4 py-3.5 text-white whitespace-nowrap">
                    Registered
                  </th>
                  <th className="px-4 py-3.5 text-right text-white whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {customers.map((customer) => {
                  const custKycStatus =
                    customer.kycStatus ||
                    (customer.kycVerified ? "Verified" : "Pending");
                  const hasAccount =
                    customer.accountsCount > 0 || Boolean(customer.accountId);

                  return (
                    <tr
                      key={customer.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      {/* Customer Name */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" variant="soft" color="accent">
                            <AvatarFallback className="text-xs font-bold">
                              {(customer.name || "C").charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate max-w-42.5">
                              {customer.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground font-mono truncate max-w-42.5">
                              Linked account:{" "}
                              {customer.accountNumber || "No bank account"}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              Total balance across accounts:{" "}
                              {formatBdt(customer.totalBalance)}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate max-w-45">
                            {customer.email}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Phone className="h-3 w-3 shrink-0" />
                          <span>{customer.phone || "—"}</span>
                        </div>
                      </td>

                      {/* Account / Profile Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={getProfileStatusColor(customer.status)}
                            className="font-semibold text-[11px]"
                          >
                            {customer.status}
                          </Chip>
                          {customer.accountStatus === "Frozen" && (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              Account Frozen
                            </span>
                          )}
                        </div>
                      </td>

                      {/* KYC Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        {custKycStatus === "Verified" ? (
                          <Chip
                            size="sm"
                            variant="soft"
                            color="success"
                            className="font-semibold text-[11px] gap-1"
                          >
                            <ShieldCheck className="h-3 w-3" />
                            <span>Verified</span>
                          </Chip>
                        ) : custKycStatus === "Rejected" ? (
                          <Chip
                            size="sm"
                            variant="soft"
                            color="danger"
                            className="font-semibold text-[11px] gap-1"
                          >
                            <ShieldX className="h-3 w-3" />
                            <span>Rejected</span>
                          </Chip>
                        ) : (
                          <Chip
                            size="sm"
                            variant="soft"
                            color="warning"
                            className="font-semibold text-[11px] gap-1"
                          >
                            <ShieldAlert className="h-3 w-3" />
                            <span>Pending</span>
                          </Chip>
                        )}
                      </td>

                      {/* Registration Date */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {customer.joinedAt}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={
                              pendingKycApprovalId === customer.id ||
                              (isFetching && !currentData)
                            }
                            onPress={() => setDetailsCustomerId(customer.id)}
                            className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-medium cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Review</span>
                          </Button>

                          {custKycStatus !== "Verified" && (
                            <Button
                              size="sm"
                              variant="outline"
                              isDisabled={isUpdatingKyc}
                              onPress={() => handleQuickApproveKyc(customer)}
                              className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </Button>
                          )}

                          {custKycStatus === "Verified" && !hasAccount && (
                            <Button
                              size="sm"
                              variant="outline"
                              onPress={() => setAccountCustomer(customer)}
                              className="h-8 gap-1 rounded-xl border-border/70 px-2.5 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                            >
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span>Open Account</span>
                            </Button>
                          )}

                          {hasAccount && customer.accountId && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onPress={() =>
                                router.push(
                                  `/dashboard/admin/accounts/${encodeURIComponent(customer.accountId!)}`,
                                )
                              }
                              className="h-8 gap-1 rounded-xl px-2.5 text-xs font-medium text-primary hover:bg-primary/10 cursor-pointer"
                            >
                              <Landmark className="h-3.5 w-3.5" />
                              <span>Account</span>
                            </Button>
                          )}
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
              customers
            </p>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                isDisabled={pagination.page <= 1}
                onPress={() => {
                  setDetailsCustomerId(null);
                  setPage(Math.max(1, pagination.page - 1));
                }}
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
                onPress={() => {
                  setDetailsCustomerId(null);
                  setPage(
                    Math.min(pagination.totalPages, pagination.page + 1),
                  );
                }}
                className="h-8 gap-1 text-xs font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Register Customer Modal */}
      <RegisterCustomerModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
      />

      {/* Customer Details & KYC Review Modal */}
      <AdminCustomerDetailsModal
        customer={detailsCustomer}
        onClose={() => setDetailsCustomerId(null)}
        onSuccess={() => refetch()}
        onKycConflict={() => refetchSelectedCustomer()}
        onOpenAccount={(cust) => setAccountCustomer(cust)}
        onViewAccount={(accId) =>
          router.push(`/dashboard/admin/accounts/${encodeURIComponent(accId)}`)
        }
      />

      {/* Create Bank Account Modal (for Verified KYC Customers) */}
      <CreateAccountModal
        isOpen={Boolean(accountCustomer)}
        onClose={() => setAccountCustomer(null)}
        mode="create"
        defaultEmail={accountCustomer?.email ?? ""}
        defaultCustomerId={accountCustomer?.id ?? ""}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
