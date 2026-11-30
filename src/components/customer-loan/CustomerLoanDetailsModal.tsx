"use client";

import React, { useMemo } from "react";
import {
  X,
  Landmark,
  CalendarClock,
  CheckCircle2,
  Clock,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import type { ILoan } from "@/types/loan.type";
import type { ITransaction } from "@/types/transaction.type";

interface ICustomerLoanDetailsModalProps {
  isOpen: boolean;
  loan: ILoan | null;
  transactions: ITransaction[];
  onClose: () => void;
}

interface IScheduleRow {
  installmentNo: number;
  dueDate: string;
  amount: number;
  status: "Paid" | "Upcoming";
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function CustomerLoanDetailsModal({
  isOpen,
  loan,
  transactions,
  onClose,
}: ICustomerLoanDetailsModalProps) {
  const repaymentHistory = useMemo(() => {
    if (!loan) return [];
    return transactions.filter((txn) => {
      if (txn.type !== "Loan Repayment") return false;
      const desc = (txn.description || "").toLowerCase();
      return (
        desc.includes(loan.id.toLowerCase()) ||
        desc.includes((loan.loanType || "").toLowerCase())
      );
    });
  }, [loan, transactions]);

  const scheduleRows = useMemo<IScheduleRow[]>(() => {
    if (!loan) return [];
    const duration = Math.max(1, Number(loan.durationMonths || 12));
    const totalPayable = Number(
      loan.totalPayable ?? loan.requestedAmount ?? 0,
    );
    const remaining = Math.max(0, Number(loan.remainingBalance ?? totalPayable));
    const emi =
      Number(loan.monthlyInstallment) > 0
        ? Number(loan.monthlyInstallment)
        : Math.round((totalPayable / duration) * 100) / 100;

    const paidAmount = Math.max(0, totalPayable - remaining);
    const paidInstallmentsCount =
      loan.status === "Completed" || remaining === 0
        ? duration
        : emi > 0
          ? Math.min(duration, Math.floor((paidAmount + 0.01) / emi))
          : 0;

    const baseDate = loan.createdAt ? new Date(loan.createdAt) : new Date();
    const validBase = Number.isNaN(baseDate.getTime())
      ? new Date()
      : baseDate;

    const rows: IScheduleRow[] = [];
    for (let i = 1; i <= duration; i++) {
      const due = new Date(validBase);
      due.setMonth(due.getMonth() + i);

      rows.push({
        installmentNo: i,
        dueDate: formatDate(due.toISOString()),
        amount: emi,
        status: i <= paidInstallmentsCount ? "Paid" : "Upcoming",
      });
    }
    return rows;
  }, [loan]);

  if (!isOpen || !loan) return null;

  const totalPayable = Number(loan.totalPayable ?? loan.requestedAmount ?? 0);
  const remaining = Math.max(0, Number(loan.remainingBalance ?? totalPayable));
  const paidTotal = Math.max(0, totalPayable - remaining);
  const progressPercent = totalPayable > 0 ? Math.min(100, Math.round((paidTotal / totalPayable) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {loan.loanType} Details
                </h2>
                <span className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--primary)]">
                  ID: {loan.id.slice(-8).toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Applied on {formatDate(loan.createdAt)} • Status: {loan.status}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* Progress / Payoff Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Repayment Progress
              </span>
              <span className="text-xs font-bold text-[var(--primary)]">
                {progressPercent}% Settled
              </span>
            </div>

            {/* Visual Bar */}
            <div className="h-2.5 w-full rounded-full bg-[var(--surface-secondary)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--primary)] to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <div>
                <span className="text-[11px] text-[var(--text-muted)]">Paid to Date</span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400">
                  ৳{paidTotal.toLocaleString("en-BD")}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-[var(--text-muted)]">Remaining Debt</span>
                <p className="font-bold text-[var(--text-primary)]">
                  ৳{remaining.toLocaleString("en-BD")}
                </p>
              </div>
            </div>
          </div>

          {/* Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Principal</span>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                ৳{Number(loan.requestedAmount ?? 0).toLocaleString("en-BD")}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Interest Rate</span>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {loan.interestRate ?? 12}% p.a.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Total Payable</span>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                ৳{totalPayable.toLocaleString("en-BD")}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Monthly EMI</span>
              <p className="text-sm font-bold text-purple-700 dark:text-purple-400">
                ৳{Number(loan.monthlyInstallment ?? 0).toLocaleString("en-BD")}
              </p>
            </div>
          </div>

          {/* Additional details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[var(--border)] p-3 space-y-1">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Declared Income</span>
              <p className="font-medium text-[var(--text-primary)]">
                ৳{Number(loan.monthlyIncome ?? 0).toLocaleString("en-BD")} / month ({loan.employmentStatus || "Employed"})
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3 space-y-1">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Tenure Duration</span>
              <p className="font-medium text-[var(--text-primary)]">
                {loan.durationMonths} Monthly Billing Cycles
              </p>
            </div>
          </div>

          {loan.staffNotes && (
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3.5 text-xs space-y-1">
              <span className="font-bold text-blue-700 dark:text-blue-300">Underwriting Notes:</span>
              <p className="text-[var(--text-secondary)]">{loan.staffNotes}</p>
            </div>
          )}

          {/* Amortization Installment Schedule */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-[var(--primary)]" />
              <span>Installment Payment Schedule</span>
            </h3>

            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-xs text-left">
                <thead className="bg-[var(--surface-secondary)]/50 border-b border-[var(--border)] text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2">Installment #</th>
                    <th className="px-3 py-2">Due Date</th>
                    <th className="px-3 py-2 text-right">Amount Due</th>
                    <th className="px-3 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/60">
                  {scheduleRows.map((row) => (
                    <tr key={row.installmentNo} className="hover:bg-[var(--surface-secondary)]/30">
                      <td className="px-3 py-2 font-mono font-medium text-[var(--text-primary)]">
                        #{row.installmentNo}
                      </td>
                      <td className="px-3 py-2 text-[var(--text-secondary)]">
                        {row.dueDate}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-[var(--text-primary)]">
                        ৳{row.amount.toLocaleString("en-BD")}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.status === "Paid" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-bold">
                            <CheckCircle2 className="h-3 w-3" />
                            Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 text-[10px] font-bold">
                            <Clock className="h-3 w-3" />
                            Upcoming
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Repayment History Ledger */}
          {repaymentHistory.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-1.5">
                <ReceiptText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Recorded Repayment Receipts</span>
              </h3>
              <div className="rounded-xl border border-[var(--border)] divide-y divide-[var(--border)]/60 text-xs">
                {repaymentHistory.map((txn) => (
                  <div key={txn.id || txn.transactionId} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[11px] font-bold text-[var(--text-primary)]">
                        {txn.transactionId}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {formatDate(txn.createdAt)}
                      </p>
                    </div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      -৳{Number(txn.amount ?? 0).toLocaleString("en-BD")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--border)] p-4 flex items-center justify-between text-xs text-[var(--text-muted)] shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>PayVibe FDIC-Insured Institutional Underwriting</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--primary)] text-white px-4 py-2 font-semibold hover:bg-[var(--primary-hover)] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
