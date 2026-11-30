"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  Landmark,
  Calculator,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useApplyLoanMutation } from "@/redux/features/loan/loan.api";
import {
  calculateLoanSummary,
  getDefaultInterestRateByType,
} from "@/lib/loan.helper";

interface ICustomerApplyLoanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const LOAN_TYPES = [
  "Personal Loan",
  "Home Loan",
  "Business Loan",
  "Auto Loan",
  "Education Loan",
];

const EMPLOYMENT_STATUSES = [
  "Salaried",
  "Self-Employed",
  "Business Owner",
  "Freelancer",
  "Other",
];

const TENURE_OPTIONS = [
  { label: "6 Months", value: "6" },
  { label: "12 Months", value: "12" },
  { label: "18 Months", value: "18" },
];

export default function CustomerApplyLoanModal({
  isOpen,
  onClose,
  onSuccess,
}: ICustomerApplyLoanModalProps) {
  const [loanType, setLoanType] = useState(LOAN_TYPES[0]);
  const [requestedAmount, setRequestedAmount] = useState("");
  const [durationMonths, setDurationMonths] = useState("12");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [employmentStatus, setEmploymentStatus] = useState(
    EMPLOYMENT_STATUSES[0],
  );
  const [description, setDescription] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [applyLoan, { isLoading }] = useApplyLoanMutation();

  const loanBreakdown = useMemo(() => {
    const amount = Number(requestedAmount);
    const months = Number(durationMonths);
    if (!amount || !months || amount <= 0 || months <= 0) return null;

    const rate = getDefaultInterestRateByType(loanType);
    return calculateLoanSummary({
      principal: amount,
      annualInterestRate: rate,
      durationMonths: months,
    });
  }, [loanType, requestedAmount, durationMonths]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const amountNum = Number(requestedAmount);
    const durationNum = Number(durationMonths);
    const incomeNum = Number(monthlyIncome);

    if (
      !loanType ||
      Number.isNaN(amountNum) ||
      amountNum <= 0 ||
      ![6, 12, 18].includes(durationNum) ||
      Number.isNaN(incomeNum) ||
      incomeNum < 0
    ) {
      setErrorMessage(
        "Please provide a valid requested amount, repayment tenure, and verified monthly income.",
      );
      return;
    }

    if (amountNum < 5000) {
      setErrorMessage("Minimum financing request is ৳5,000.");
      return;
    }

    if (amountNum > 5000000) {
      setErrorMessage("Maximum financing request through customer portal is ৳5,000,000.");
      return;
    }

    if (!acceptedTerms) {
      setErrorMessage(
        "Please agree to the credit assessment terms and regulatory disclosures.",
      );
      return;
    }

    try {
      await applyLoan({
        loanType,
        requestedAmount: amountNum,
        durationMonths: durationNum,
        monthlyIncome: incomeNum,
        employmentStatus,
        description: description.trim() || undefined,
      }).unwrap();

      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to submit loan application. Please try again.";
      setErrorMessage(message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Apply for Loan Facility
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Fast institutional review with transparent monthly repayment terms
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            aria-label="Close application modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 flex-1">
          {errorMessage && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Loan Type & Tenure */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Loan Category *
              </label>
              <select
                value={loanType}
                onChange={(e) => setLoanType(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
              >
                {LOAN_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Repayment Tenure *
              </label>
              <select
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
              >
                {TENURE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Requested Amount & Monthly Income */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Requested Principal (৳) *
              </label>
              <input
                type="number"
                min="5000"
                step="1000"
                value={requestedAmount}
                onChange={(e) => setRequestedAmount(e.target.value)}
                placeholder="e.g. 100000"
                required
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Monthly Net Income (৳) *
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(e.target.value)}
                placeholder="e.g. 45000"
                required
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          {/* Employment Status */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
              Employment Status *
            </label>
            <select
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-3 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] cursor-pointer"
            >
              {EMPLOYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {/* Purpose / Description */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
              Financing Purpose / Remarks (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State the purpose of this loan facility (e.g. Home renovation, Working capital, Tuition fees)..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-3 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>

          {/* Live Loan Calculation Preview */}
          {loanBreakdown && (
            <div className="rounded-xl border border-[var(--primary)]/30 bg-[var(--primary-soft)]/20 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[var(--primary)]">
                <Calculator className="h-4 w-4" />
                <span>Estimated Financing Breakdown</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
                <div className="rounded-lg bg-[var(--surface)] p-2 border border-[var(--border)]/60">
                  <span className="text-[10px] text-[var(--text-muted)]">Annual Rate</span>
                  <p className="font-bold text-[var(--text-primary)]">
                    {loanBreakdown.annualInterestRate}% p.a.
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--surface)] p-2 border border-[var(--border)]/60">
                  <span className="text-[10px] text-[var(--text-muted)]">Total Interest</span>
                  <p className="font-bold text-[var(--text-primary)]">
                    ৳{loanBreakdown.totalInterest.toLocaleString("en-BD")}
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--surface)] p-2 border border-[var(--border)]/60">
                  <span className="text-[10px] text-[var(--text-muted)]">Total Payable</span>
                  <p className="font-bold text-[var(--text-primary)]">
                    ৳{loanBreakdown.totalPayable.toLocaleString("en-BD")}
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--surface)] p-2 border border-[var(--border)]/60">
                  <span className="text-[10px] text-[var(--text-muted)]">Monthly EMI</span>
                  <p className="font-bold text-purple-700 dark:text-purple-400">
                    ৳{loanBreakdown.monthlyInstallment.toLocaleString("en-BD")}
                  </p>
                </div>
              </div>

              <p className="text-[10px] text-[var(--text-muted)] pt-1 text-center">
                Final approval and rate terms subject to bank compliance &amp; credit review.
              </p>
            </div>
          )}

          {/* Terms & Declarations */}
          <div className="flex items-start gap-2.5 pt-2">
            <input
              type="checkbox"
              id="loan-terms"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
            />
            <label htmlFor="loan-terms" className="text-xs text-[var(--text-secondary)] leading-relaxed cursor-pointer select-none">
              I authorize PayVibe Banking to perform an automated credit assessment based on my declared monthly income and depository account history.
            </label>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] text-white px-5 py-2 text-xs font-semibold hover:bg-[var(--primary-hover)] transition cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting Application...</span>
                </>
              ) : (
                <span>Submit Loan Application</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
