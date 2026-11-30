"use client";

import React from "react";
import { Chip } from "@heroui/react";
import { Wallet, CheckCircle2 } from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface ICustomerAccountSwitcherProps {
  accounts: IAccount[];
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
}

const formatCurrency = (amount: number) => {
  return `৳${Number(amount ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function CustomerAccountSwitcher({
  accounts,
  selectedAccountId,
  onSelectAccount,
}: ICustomerAccountSwitcherProps) {
  if (accounts.length <= 1) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Switch Depository Account ({accounts.length} Accounts)
        </p>
        <span className="text-[11px] text-[var(--text-muted)]">
          Click an account to update overview metrics
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((acc) => {
          const isSelected = acc.id === selectedAccountId;
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() => onSelectAccount(acc.id)}
              className={`relative rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary-soft)]/20 shadow-xs ring-1 ring-[var(--primary)]/40"
                  : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-secondary)] text-[var(--text-muted)]'}`}>
                    <Wallet className="h-3.5 w-3.5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {acc.accountNumber}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Chip
                    size="sm"
                    variant="soft"
                    color={acc.status === "Active" ? "success" : "warning"}
                    className="text-[10px] h-5"
                  >
                    {acc.status}
                  </Chip>
                  {isSelected && (
                    <CheckCircle2 className="h-4 w-4 text-[var(--primary)] shrink-0" />
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <p className="text-xs text-[var(--text-secondary)]">
                  {acc.accountType || "Savings"}
                </p>
                <p className="text-base font-bold text-[var(--text-primary)]">
                  {formatCurrency(Number(acc.balance ?? 0))}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
