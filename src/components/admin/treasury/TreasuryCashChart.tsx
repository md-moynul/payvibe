"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, Spinner } from "@heroui/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, TrendingUp } from "lucide-react";
import { useGetTreasuryCashHistoryQuery } from "@/redux/features/admin/admin.api";

type TTreasuryRange = "1M" | "3M" | "YTD";

interface IChartPoint {
  dateKey: string;
  label: string;
  cashBalance: number;
  netFlow: number;
  entries: number;
}

const RANGE_OPTIONS: { id: TTreasuryRange; label: string }[] = [
  { id: "1M", label: "Past Month" },
  { id: "3M", label: "3 Months" },
  { id: "YTD", label: "Year to Date" },
];

function getDhakaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

function getRangeBounds(
  range: TTreasuryRange,
  todayKey: string,
): { from: string; to: string } {
  const start = new Date(`${todayKey}T00:00:00.000Z`);

  if (range === "1M") {
    start.setUTCDate(start.getUTCDate() - 30);
  } else if (range === "3M") {
    start.setUTCDate(start.getUTCDate() - 90);
  } else {
    start.setUTCMonth(0, 1);
  }

  return {
    from: start.toISOString().slice(0, 10),
    to: todayKey,
  };
}

function getMillisecondsUntilDhakaMidnight(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const localAsUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );
  const offset = localAsUtc - Math.floor(now.getTime() / 1000) * 1000;
  const nextLocalDayAsUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day") + 1,
  );
  return Math.max(1000, nextLocalDayAsUtc - offset - now.getTime());
}

function formatAxisCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}৳${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}৳${(abs / 1_000).toFixed(0)}k`;
  return `${sign}৳${abs}`;
}

export default function TreasuryCashChart() {
  const [range, setRange] = useState<TTreasuryRange>("1M");
  const [todayKey, setTodayKey] = useState(() => getDhakaDateKey(new Date()));
  const { from, to } = useMemo(
    () => getRangeBounds(range, todayKey),
    [range, todayKey],
  );
  const {
    data: historyResponse,
    isLoading,
    isError,
    refetch,
  } = useGetTreasuryCashHistoryQuery();
  const history = historyResponse?.data;

  useEffect(() => {
    let timer: number;
    const updateAtMidnight = () => {
      const now = new Date();
      setTodayKey(getDhakaDateKey(now));
      void refetch();
      timer = window.setTimeout(
        updateAtMidnight,
        getMillisecondsUntilDhakaMidnight(now) + 50,
      );
    };

    timer = window.setTimeout(
      updateAtMidnight,
      getMillisecondsUntilDhakaMidnight(new Date()) + 50,
    );
    return () => window.clearTimeout(timer);
  }, [refetch]);

  const chartData = useMemo<IChartPoint[]>(() => {
    if (!history || history.daily.length === 0) return [];

    const points: IChartPoint[] = [];
    let runningBalance = 0;
    for (const item of history.daily) {
      runningBalance = Number(
        (runningBalance + Number(item.cashDelta || 0)).toFixed(2),
      );
      if (item.dateKey >= from && item.dateKey <= to) {
        const [year, month, day] = item.dateKey.split("-").map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        const label = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        points.push({
          dateKey: item.dateKey,
          label,
          cashBalance: runningBalance,
          netFlow: Number(item.cashDelta || 0),
          entries: item.entries,
        });
      }
    }

    return points;
  }, [history, from, to]);

  return (
    <Card className="p-0 rounded-2xl border border-(--border) bg-(--surface) shadow-sm h-full">
      <CardContent className="p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
        {/* Chart Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-(--text-primary)">
                Cash Balance History
              </h2>
              <p className="text-xs text-(--text-muted) mt-0.5">
                Current Vault:{" "}
                <span className="font-mono font-semibold text-(--text-primary)">
                  {history
                    ? `৳${history.currentCashBalance.toLocaleString("en-BD")}`
                    : "Loading..."}
                </span>
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex items-center gap-1 rounded-xl border border-(--border) bg-(--surface-secondary) p-1 self-start sm:self-auto"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#635BFF] text-white shadow-xs"
                      : "text-(--text-secondary) hover:text-(--text-primary)"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Prominent Chart Area */}
        {isError && history && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-400"
          >
            <span>Unable to refresh cash history. Showing the last loaded data.</span>
            <button type="button" className="underline" onClick={() => refetch()}>
              Retry
            </button>
          </div>
        )}
        <div className="w-full h-72 sm:h-80">
          {isError && !history ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-sm text-rose-600 dark:text-rose-400">
              <span>Unable to load cash history.</span>
              <button type="button" className="underline" onClick={() => refetch()}>
                Retry
              </button>
            </div>
          ) : isLoading || !history ? (
            <div className="h-full flex items-center justify-center gap-2 text-sm text-(--text-muted)">
              <Spinner size="sm" />
              <span>Loading historical ledger curve...</span>
            </div>
          ) : chartData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 rounded-2xl border border-dashed border-(--border) bg-(--surface-secondary)/30">
              <div className="h-12 w-12 rounded-2xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center mb-3">
                <BarChart3 className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-(--text-primary)">
                No cash movement recorded in this period
              </p>
              <p className="text-xs text-(--text-muted) mt-1 max-w-sm leading-relaxed">
                Record Initial Capital, operational expenses, or process
                customer deposits, withdrawals, and loans to chart real ledger
                history.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 12, right: 14, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="treasuryCashGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#635BFF" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#635BFF" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisCurrency}
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as IChartPoint;
                    return (
                      <div className="rounded-xl border border-(--border) bg-(--surface-elevated) px-4 py-3 shadow-xl text-xs space-y-1">
                        <p className="font-bold text-(--text-primary)">
                          {pt.dateKey}
                        </p>
                        <p className="text-(--text-secondary)">
                          Cash Balance:{" "}
                          <span className="font-mono font-bold text-[#635BFF] dark:text-[#8B83FF]">
                            ৳{pt.cashBalance.toLocaleString("en-BD")}
                          </span>
                        </p>
                        <p className="text-(--text-secondary)">
                          Net Cash Flow:{" "}
                          <span
                            className={`font-mono font-semibold ${
                              pt.netFlow >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {pt.netFlow >= 0 ? "+" : "-"}৳
                            {Math.abs(pt.netFlow).toLocaleString("en-BD")}
                          </span>
                        </p>
                        <p className="text-xs text-(--text-muted)">
                          {pt.entries} ledger{" "}
                          {pt.entries === 1 ? "entry" : "entries"}
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cashBalance"
                  stroke="#635BFF"
                  strokeWidth={2.5}
                  fill="url(#treasuryCashGrad)"
                  activeDot={{
                    r: 5,
                    fill: "#635BFF",
                    stroke: "#fff",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
