"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, Spinner } from "@heroui/react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { FileText, Activity, Inbox } from "lucide-react";
import type { ITransaction } from "@/types/transaction.type";
import type { ILoan } from "@/types/loan.type";
import ChartTimeframeToggle, { type TTimeframe } from "@/components/admin/ChartTimeframeToggle";

interface IAdminActivityAndLoanChartsProps {
  transactions: ITransaction[];
  loans: ILoan[];
  isLoading?: boolean;
}

interface ILoanStatItem {
  stage: string;
  count: number;
  color: string;
}

interface IDailyActivityItem {
  month: string;
  transactions: number;
  loans: number;
}

function getRollingDaysActivityMap(
  daysCount = 7,
  referenceDate = new Date(),
): Map<string, IDailyActivityItem> {
  const map = new Map<string, IDailyActivityItem>();
  const refTime = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(refTime - i * 24 * 60 * 60 * 1000);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth();
    const day = d.getUTCDate();
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    map.set(key, {
      month: label,
      transactions: 0,
      loans: 0,
    });
  }

  return map;
}

interface ITooltipPayloadItem {
  color?: string;
  fill?: string;
  stroke?: string;
  name?: string;
  value?: number;
}

interface ICustomTooltipProps {
  active?: boolean;
  payload?: ITooltipPayloadItem[];
  label?: string;
}

function ActivityTooltip({ active, payload, label }: ICustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-border/80 bg-card/95 p-3.5 shadow-xl backdrop-blur-md">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">{label}</p>
        <div className="space-y-1.5">
          {payload.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-foreground/85">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color || item.fill || item.stroke }}
                />
                {item.name}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {Number(item.value ?? 0).toLocaleString("en-BD")}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

export default function AdminActivityAndLoanCharts({
  transactions,
  loans,
  isLoading = false,
}: IAdminActivityAndLoanChartsProps) {
  const [loanTimeframe, setLoanTimeframe] = useState<TTimeframe>(30);
  const [velocityTimeframe, setVelocityTimeframe] = useState<TTimeframe>(7);

  // Filter loans by timeframe
  const filteredLoans = useMemo(() => {
    let refDate = new Date();
    for (const loan of loans) {
      if (loan.createdAt) {
        const d = new Date(loan.createdAt);
        if (!Number.isNaN(d.getTime()) && d > refDate) refDate = d;
      }
    }
    const cutoff = new Date(refDate.getTime() - loanTimeframe * 24 * 60 * 60 * 1000);
    const inWindow = loans.filter((l) => {
      if (!l.createdAt) return true;
      const d = new Date(l.createdAt);
      if (Number.isNaN(d.getTime())) return true;
      return d >= cutoff;
    });
    // Fall back to all loans if none in window so the portfolio always displays available state
    return inWindow.length > 0 ? inWindow : loans;
  }, [loans, loanTimeframe]);

  const loanStats = useMemo<ILoanStatItem[]>(() => {
    let approvedOrActive = 0;
    let pendingOrReview = 0;
    let rejected = 0;
    let completed = 0;

    for (const loan of filteredLoans) {
      if (loan.status === "Approved" || loan.status === "Active") {
        approvedOrActive += 1;
      } else if (loan.status === "Pending" || loan.status === "Under Review") {
        pendingOrReview += 1;
      } else if (loan.status === "Rejected") {
        rejected += 1;
      } else if (loan.status === "Completed") {
        completed += 1;
      }
    }

    return [
      { stage: "Approved / Active", count: approvedOrActive, color: "#10b981" },
      { stage: "Pending / Review", count: pendingOrReview, color: "#f59e0b" },
      { stage: "Rejected", count: rejected, color: "#ef4444" },
      { stage: "Completed", count: completed, color: "#3b82f6" },
    ];
  }, [filteredLoans]);

  const totalLoans = loans.length;
  const filteredTotalLoans = filteredLoans.length;
  const approvedLoans = useMemo(
    () =>
      filteredLoans.filter((l) => l.status === "Approved" || l.status === "Active").length,
    [filteredLoans],
  );
  const approvalRate =
    filteredTotalLoans > 0 ? Math.round((approvedLoans / filteredTotalLoans) * 100) : 0;

  const dailyActivity = useMemo<IDailyActivityItem[]>(() => {
    let refDate = new Date();
    for (const txn of transactions) {
      if (txn.createdAt) {
        const d = new Date(txn.createdAt);
        if (!Number.isNaN(d.getTime()) && d > refDate) refDate = d;
      }
    }
    for (const loan of loans) {
      if (loan.createdAt) {
        const d = new Date(loan.createdAt);
        if (!Number.isNaN(d.getTime()) && d > refDate) refDate = d;
      }
    }

    const map = getRollingDaysActivityMap(velocityTimeframe, refDate);

    for (const txn of transactions) {
      if (!txn.createdAt) continue;
      const d = new Date(txn.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
      const item = map.get(key);
      if (item) item.transactions += 1;
    }

    for (const loan of loans) {
      if (!loan.createdAt) continue;
      const d = new Date(loan.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
      const item = map.get(key);
      if (item) item.loans += 1;
    }

    return Array.from(map.values());
  }, [transactions, loans, velocityTimeframe]);

  const hasActivityData = useMemo(
    () => dailyActivity.some((d) => d.transactions > 0 || d.loans > 0),
    [dailyActivity],
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Loan Portfolio Distribution */}
      <Card className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs transition-all duration-200 hover:shadow-md">
        <CardContent className="space-y-4 p-0">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-indigo-500/10 p-1.5 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold text-foreground">
                  Loan Portfolio Distribution
                </h2>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Credit applications breakdown by lifecycle stage
              </p>
            </div>

            {/* Reusable Timeframe Toggle Tab */}
            <div className="shrink-0">
              <ChartTimeframeToggle
                value={loanTimeframe}
                onChange={setLoanTimeframe}
                size="sm"
              />
            </div>
          </div>

          {/* Clean Metrics Summary Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              {totalLoans} Total Loans
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {approvalRate}% Approved
            </span>
            <span className="ml-auto text-[11px] text-muted-foreground font-medium">
              Last {loanTimeframe} Days
            </span>
          </div>

          {isLoading ? (
            <div className="flex h-72 items-center justify-center">
              <Spinner size="md" color="accent" />
            </div>
          ) : totalLoans === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border/80 bg-muted/10 p-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Inbox className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-foreground">
                  No Loan Applications Recorded
                </span>
                <p className="mt-1 max-w-xs text-[11px] text-muted-foreground">
                  No customer loan applications have been submitted yet. New loan requests will be cataloged here automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={loanStats}
                  margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis
                    dataKey="stage"
                    tick={{ fontSize: 11 }}
                    interval={0}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip content={<ActivityTooltip />} cursor={{ fill: "currentColor", opacity: 0.05 }} />
                  <Bar dataKey="count" name="Applications" radius={[8, 8, 0, 0]}>
                    {loanStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Monthly Loan Performance & Banking Activity */}
      <Card className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs transition-all duration-200 hover:shadow-md">
        <CardContent className="space-y-4 p-0">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Activity className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold text-foreground">
                  Monthly Banking Performance
                </h2>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Frequency of transactions &amp; loans over the last {velocityTimeframe} days
              </p>
            </div>

            {/* Reusable Timeframe Toggle Tab */}
            <div className="shrink-0">
              <ChartTimeframeToggle
                value={velocityTimeframe}
                onChange={setVelocityTimeframe}
                size="sm"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex h-72 items-center justify-center">
              <Spinner size="md" color="accent" />
            </div>
          ) : !hasActivityData ? (
            <div className="flex h-72 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border/80 bg-muted/10 p-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Inbox className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-foreground">
                  No Banking Activity Logged
                </span>
                <p className="mt-1 max-w-xs text-[11px] text-muted-foreground">
                  No transactions or loan filings occurred in the last {velocityTimeframe} days. New platform activity will graph dynamically.
                </p>
              </div>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={dailyActivity}
                  margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11 }}
                    interval={velocityTimeframe === 30 ? 3 : velocityTimeframe === 15 ? 1 : 0}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip content={<ActivityTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                    iconType="circle"
                  />
                  <Line
                    type="monotone"
                    dataKey="transactions"
                    name="Transactions"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#ffffff", strokeWidth: 2, stroke: "#10b981" }}
                    activeDot={{ r: 6, fill: "#10b981" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="loans"
                    name="Loan Applications"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#ffffff", strokeWidth: 2, stroke: "#3b82f6" }}
                    activeDot={{ r: 6, fill: "#3b82f6" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
