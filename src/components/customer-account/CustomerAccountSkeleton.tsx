"use client";

import React from "react";

export default function CustomerAccountSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-2">
          <div className="h-3 w-40 rounded-lg bg-[var(--surface-secondary)]" />
          <div className="h-7 w-56 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="h-3.5 w-72 rounded-lg bg-[var(--surface-secondary)]" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="h-9 w-24 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="h-9 w-24 rounded-xl bg-[var(--surface-secondary)]" />
        </div>
      </div>

      {/* Summary Metrics Skeletons */}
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
            <div className="h-6 w-32 rounded-lg bg-[var(--surface-secondary)]" />
            <div className="h-3 w-40 rounded-md bg-[var(--surface-secondary)]" />
          </div>
        ))}
      </div>

      {/* Account Cards Grid Skeletons */}
      <div className="space-y-3">
        <div className="h-4 w-48 rounded-md bg-[var(--surface-secondary)]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-8 w-28 rounded-xl bg-[var(--surface-secondary)]" />
                <div className="h-5 w-16 rounded-full bg-[var(--surface-secondary)]" />
              </div>
              <div className="h-8 w-full rounded-xl bg-[var(--surface-secondary)]" />
              <div className="h-7 w-36 rounded-lg bg-[var(--surface-secondary)]" />
            </div>
          ))}
        </div>
      </div>

      {/* Limits Breakdown Skeleton */}
      <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="h-6 w-48 rounded-lg bg-[var(--surface-secondary)]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-[var(--surface-secondary)]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[var(--surface-secondary)]" />
          ))}
        </div>
      </div>

      {/* Transactions Skeleton */}
      <div className="h-72 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <div className="flex justify-between">
          <div className="h-5 w-40 rounded-lg bg-[var(--surface-secondary)]" />
          <div className="h-8 w-48 rounded-xl bg-[var(--surface-secondary)]" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 rounded-xl bg-[var(--surface-secondary)]" />
        ))}
      </div>
    </div>
  );
}
