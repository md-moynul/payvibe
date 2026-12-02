"use client";

import React from "react";
import { Avatar, AvatarFallback, Chip } from "@heroui/react";
import { KeyRound, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useAppSelector } from "@/redux/hook";
import { selectCurrentUser } from "@/redux/features/auth";
import type { IAccount } from "@/types/account.type";

interface ICustomerProfileSummaryCardProps {
  activeAccount?: IAccount | null;
}

export default function CustomerProfileSummaryCard({
  activeAccount,
}: ICustomerProfileSummaryCardProps) {
  const user = useAppSelector(selectCurrentUser);

  if (!user) return null;

  const displayName = user.name || activeAccount?.ownerName || "Customer";
  const displayEmail = user.email || activeAccount?.ownerEmail || "—";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <section
      aria-label="Personal Profile and Security Overview"
      className="rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-(--border) pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            size="md"
            variant="soft"
            className="h-11 w-11 shrink-0 bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] font-bold"
          >
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-(--text-primary) truncate">
                {displayName}
              </h2>
              <Chip
                size="sm"
                variant="soft"
                color="accent"
                className="font-semibold text-[11px]"
              >
                Customer Profile
              </Chip>
            </div>
            <p className="text-xs text-(--text-secondary) truncate">
              Authenticated identity &amp; security posture
            </p>
          </div>
        </div>

        {activeAccount && (
          <Chip
            size="sm"
            variant="soft"
            color={
              activeAccount.status === "Active"
                ? "success"
                : activeAccount.status === "Frozen"
                  ? "warning"
                  : "danger"
            }
            className="font-semibold text-xs self-start sm:self-auto"
          >
            Account: {activeAccount.status}
          </Chip>
        )}
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/50 p-3.5">
          <dt className="flex items-center gap-1.5 font-medium text-(--text-muted)">
            <User className="h-3.5 w-3.5 text-[#635BFF] dark:text-[#8B83FF]" />
            <span>Account Holder</span>
          </dt>
          <dd className="mt-1.5 font-semibold text-(--text-primary) truncate">
            {displayName}
          </dd>
        </div>

        <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/50 p-3.5">
          <dt className="flex items-center gap-1.5 font-medium text-(--text-muted)">
            <Mail className="h-3.5 w-3.5 text-[#635BFF] dark:text-[#8B83FF]" />
            <span>Registered Email</span>
          </dt>
          <dd className="mt-1.5 font-semibold text-(--text-primary) truncate">
            {displayEmail}
          </dd>
        </div>

        <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/50 p-3.5">
          <dt className="flex items-center gap-1.5 font-medium text-(--text-muted)">
            <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Login Password</span>
          </dt>
          <dd className="mt-1.5 font-mono font-semibold text-(--text-primary)">
            ••••••••••••
          </dd>
        </div>

        <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/50 p-3.5">
          <dt className="flex items-center gap-1.5 font-medium text-(--text-muted)">
            <KeyRound className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Transfer Security</span>
          </dt>
          <dd className="mt-1.5 flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>PIN Verification Active</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
