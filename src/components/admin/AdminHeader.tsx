"use client";

import React from "react";
import { Avatar, AvatarFallback, Button } from "@heroui/react";
import { RefreshCw, UserPlus, PlusCircle, Calendar } from "lucide-react";

interface IAdminHeaderProps {
  userName?: string | null;
  userEmail?: string | null;
  isLoading?: boolean;
  onRefresh: () => void;
  onOpenRegisterModal: () => void;
  onOpenCreateAccountModal: () => void;
}

export default function AdminHeader({
  userName,
  userEmail,
  isLoading,
  onRefresh,
  onOpenRegisterModal,
  onOpenCreateAccountModal,
}: IAdminHeaderProps) {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date());

  const initials = (userName || userEmail || "AD")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-4">
        <Avatar size="lg" className="h-12 w-12 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] font-bold text-base shadow-xs shrink-0">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Admin Overview
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Governance
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Monitor platform performance and banking operations.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] pt-0.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>{currentDate} (Dhaka Time)</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2 sm:pt-0">
        <Button
          variant="outline"
          size="sm"
          onPress={onRefresh}
          isDisabled={isLoading}
          className="h-9 gap-1.5 rounded-xl border-[var(--border)] font-semibold text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
          aria-label="Refresh data"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-[var(--primary)]" : ""}`}
          />
          <span>Refresh</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onPress={onOpenRegisterModal}
          className="h-9 gap-1.5 rounded-xl border-[var(--border)] font-semibold text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
        >
          <UserPlus className="h-3.5 w-3.5 text-[var(--primary)]" />
          <span>Register Customer</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          onPress={onOpenCreateAccountModal}
          className="h-9 gap-1.5 rounded-xl font-semibold text-xs bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-xs cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Open Account</span>
        </Button>
      </div>
    </div>
  );
}
