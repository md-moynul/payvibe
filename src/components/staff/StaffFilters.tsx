"use client";

import React from "react";
import { Card, Button } from "@heroui/react";
import {
  Search,
  RotateCcw,
  X,
  ChevronDown,
  ArrowUpDown,
  Filter,
} from "lucide-react";
import type { TStaffSortBy, TStaffStatus } from "@/types/staff.type";

const SORT_OPTIONS: { label: string; value: TStaffSortBy }[] = [
  { label: "Newest Joined", value: "newest" },
  { label: "Oldest Joined", value: "oldest" },
  { label: "Name: A to Z", value: "name-asc" },
  { label: "Name: Z to A", value: "name-desc" },
];

const STATUS_OPTIONS: { label: string; value: TStaffStatus | "all" }[] = [
  { label: "All Statuses", value: "all" },
  { label: "Active", value: "Active" },
  { label: "Suspended", value: "Suspended" },
  { label: "Inactive", value: "Inactive" },
];

interface IStaffFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: TStaffSortBy;
  onSortChange: (value: TStaffSortBy) => void;
  statusFilter: TStaffStatus | "all";
  onStatusChange: (value: TStaffStatus | "all") => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  filteredCount?: number;
}

export default function StaffFilters({
  search,
  onSearchChange,
  sortBy,
  onSortChange,
  statusFilter,
  onStatusChange,
  onReset,
  hasActiveFilters,
  filteredCount,
}: IStaffFiltersProps) {
  return (
    <Card className="rounded-2xl border border-border bg-card p-2.5 sm:p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Filter Icon Anchor with Active Indicator */}
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-info/20 bg-info/10 text-info shrink-0">
          <Filter className="h-4 w-4" aria-hidden="true" />
          {hasActiveFilters && (
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-info ring-2 ring-card animate-pulse" />
          )}
        </div>

        {/* Search by Staff Name / Email / Phone */}
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search staff by name, work email, or phone..."
            className="h-10 w-full rounded-xl border border-border/80 bg-background pl-9 pr-8 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground/70 hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sort Selector */}
        <div className="relative min-w-[140px] flex-1 sm:flex-initial sm:w-44">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as TStaffSortBy)}
            aria-label="Sort staff members"
            className="h-10 w-full appearance-none rounded-xl border border-border bg-background pl-8 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
          >
            {SORT_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

        {/* Status Filter */}
        <div className="relative min-w-[130px] flex-1 sm:flex-initial sm:w-36">
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusChange(e.target.value as TStaffStatus | "all")
            }
            aria-label="Filter by staff status"
            className="h-10 w-full appearance-none rounded-xl border border-border bg-background pl-3.5 pr-8 text-xs font-medium text-foreground outline-none transition hover:border-primary/50 focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
          >
            {STATUS_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

        {/* Reset Button */}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onPress={onReset}
          isDisabled={!hasActiveFilters}
          className="h-10 shrink-0 gap-1.5 px-3 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
          {hasActiveFilters && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">
              {typeof filteredCount === "number" ? filteredCount : "Active"}
            </span>
          )}
        </Button>
      </div>
    </Card>
  );
}