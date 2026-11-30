"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Chip,
  Spinner,
} from "@heroui/react";
import { ArrowRight, ArrowUpRight, Snowflake, CheckCircle2 } from "lucide-react";
import type { IAccount } from "@/types/account.type";

interface IRecentAccountsTableProps {
  accounts: IAccount[];
  isLoading?: boolean;
  onToggleFreeze?: (account: IAccount) => void;
}

export default function RecentAccountsTable({
  accounts,
  isLoading,
  onToggleFreeze,
}: IRecentAccountsTableProps) {
  const router = useRouter();

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return "—";
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "—";
    }
  };

  return (
    <Card className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 p-5">
        <div>
          <CardTitle className="text-base font-bold text-foreground">
            Recent Bank Accounts
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            Latest customer accounts registered on the PayVibe core ledger
          </CardDescription>
        </div>
        <Link
          href="/dashboard/admin/accounts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline group"
        >
          <span>View all accounts</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
            <Spinner size="md" color="accent" />
            <span>Loading bank accounts...</span>
          </div>
        ) : accounts.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No bank accounts created yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-3.5 py-3 text-white whitespace-nowrap">Account</th>
                  <th className="px-2.5 py-3 text-center text-white whitespace-nowrap">Type</th>
                  <th className="px-2.5 py-3 text-right text-white whitespace-nowrap">Balance</th>
                  <th className="px-2.5 py-3 text-center text-white whitespace-nowrap">Status</th>
                  <th className="px-3.5 py-3 text-right text-white whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {accounts.slice(0, 5).map((acc) => (
                  <tr
                    key={acc.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-3.5 py-2.5 align-middle">
                      <div className="font-semibold text-foreground font-mono text-xs sm:text-sm">
                        {acc.accountNumber}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <span className="truncate max-w-[110px] sm:max-w-[140px]">
                          {acc.ownerName || "Customer"}
                        </span>
                        <span>•</span>
                        <span className="whitespace-nowrap">
                          {formatDate(acc.createdAt)}
                        </span>
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 align-middle text-center">
                      <Chip
                        size="sm"
                        variant="soft"
                        color="default"
                        className="font-medium text-[11px] h-6 px-1.5"
                      >
                        {acc.accountType}
                      </Chip>
                    </td>
                    <td className="px-2.5 py-2.5 align-middle text-right font-bold text-foreground tabular-nums whitespace-nowrap text-xs sm:text-sm">
                      ৳{(Number(acc.balance) || 0).toLocaleString("en-BD")}
                    </td>
                    <td className="px-2.5 py-2.5 align-middle text-center">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={acc.status === "Active" ? "success" : "danger"}
                        className="font-semibold text-[11px] h-6 px-1.5"
                      >
                        {acc.status}
                      </Chip>
                    </td>
                    <td className="px-3.5 py-2.5 align-middle text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onPress={() =>
                            router.push(`/dashboard/admin/accounts/${acc.id}`)
                          }
                          className="h-7 px-2 text-[11px] font-medium text-primary hover:bg-primary/10 cursor-pointer min-w-0"
                        >
                          <span>Details</span>
                          <ArrowUpRight className="h-3 w-3 ml-0.5" />
                        </Button>
                        {onToggleFreeze && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() => onToggleFreeze(acc)}
                            className={`h-7 px-2 text-[11px] font-semibold cursor-pointer min-w-0 ${
                              acc.status === "Frozen"
                                ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                                : "text-amber-600 hover:text-amber-700 hover:bg-amber-500/10"
                            }`}
                          >
                            {acc.status === "Frozen" ? (
                              <span className="flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Unfreeze</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Snowflake className="h-3 w-3" />
                                <span>Freeze</span>
                              </span>
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
