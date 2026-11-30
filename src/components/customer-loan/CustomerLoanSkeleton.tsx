"use client";

import React from "react";

export default function CustomerLoanSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-2">
          <div className="h-3 w-40 rounded-lg bg-[var(--surface-secondary)]" />
          <div className="h-7 w-64 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="h-3.5 w-80 rounded-lg bg-[var(--surface-secondary)]" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-32 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="h-9 w-32 rounded-xl bg-[var(--surface-secondary)]" />
        </div>
      </div>

      {/* Repayment Banner Skeleton */}
      <div className="h-16 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4" />

      {/* Stats Skeletons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 w-24 rounded-md bg-[var(--surface-secondary)]" />
              <div className="h-8 w-8 rounded-xl bg-[var(--surface-secondary)]" />
            </div>
            <div className="h-7 w-32 rounded-lg bg-[var(--surface-secondary)]" />
            <div className="h-3 w-40 rounded-md bg-[var(--surface-secondary)]" />
          </div>
        ))}
      </div>

      {/* Filters Skeleton */}
      <div className="h-14 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3" />

      {/* Table Skeleton */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-[var(--border)]">
          <div className="h-5 w-40 rounded-lg bg-[var(--surface-secondary)]" />
          <div className="h-5 w-24 rounded-lg bg-[var(--surface-secondary)]" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-14 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/60"
          />
        ))}
      </div>
    </div>
  );
}
