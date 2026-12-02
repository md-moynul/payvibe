"use client";

import React, { useMemo, useState } from "react";
import { toast } from "@heroui/react";
import { AlertCircle, RotateCcw } from "lucide-react";
import CustomerLoanHeader from "@/components/customer-loan/CustomerLoanHeader";
import CustomerBankingGuard from "@/components/customer-dashboard/CustomerBankingGuard";
import CustomerLoanStats from "@/components/customer-loan/CustomerLoanStats";
import CustomerLoanRepaymentBanner from "@/components/customer-loan/CustomerLoanRepaymentBanner";
import CustomerLoanList from "@/components/customer-loan/CustomerLoanList";
import CustomerLoanDetailsModal from "@/components/customer-loan/CustomerLoanDetailsModal";
import CustomerApplyLoanModal from "@/components/customer-loan/CustomerApplyLoanModal";
import CustomerLoanSkeleton from "@/components/customer-loan/CustomerLoanSkeleton";
import {
  useGetLoansQuery,
  useRepayLoanMutation,
} from "@/redux/features/loan/loan.api";
import { useGetTransactionsQuery } from "@/redux/features/transaction/transaction.api";
import type { ILoan } from "@/types/loan.type";
import type { ITransaction } from "@/types/transaction.type";

const REPAYMENT_START_DAY = 1;
const REPAYMENT_END_DAY = 10;

function getRepaymentWindowInfo(now: Date = new Date()) {
  const day = now.getDate();
  const isOpen = day >= REPAYMENT_START_DAY && day <= REPAYMENT_END_DAY;

  if (isOpen) {
    return {
      isOpen: true,
      message: `Installment payment window is currently OPEN (${REPAYMENT_START_DAY}st – ${REPAYMENT_END_DAY}th of every month). Monthly installments will deduct directly from your linked depository balance.`,
    };
  }

  const nextWindowDate = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    REPAYMENT_START_DAY,
  );
  const nextDateStr = nextWindowDate.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return {
    isOpen: false,
    message: `Loan installments can only be settled between the ${REPAYMENT_START_DAY}st and ${REPAYMENT_END_DAY}th of each month. Next scheduled repayment window opens on ${nextDateStr}.`,
  };
}

export default function CustomerLoansPage() {
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [selectedScheduleLoan, setSelectedScheduleLoan] = useState<ILoan | null>(null);

  const repaymentWindow = useMemo(() => getRepaymentWindowInfo(), []);

  // 1. Fetch Loans
  const { data: loansData, isLoading: loansLoading, isError: loansError, refetch: refetchLoans } =
    useGetLoansQuery();

  // 2. Fetch Transactions (for repayment ledger integration)
  const { data: transactionsData } = useGetTransactionsQuery({
    limit: 100,
  });

  // 3. Repay Mutation
  const [repayLoan, { isLoading: isRepaying }] = useRepayLoanMutation();

  const loans = useMemo<ILoan[]>(() => loansData?.data ?? [], [loansData]);
  const transactions = useMemo<ITransaction[]>(
    () => (transactionsData?.data as ITransaction[] | undefined) ?? [],
    [transactionsData],
  );

  const activeLoansCount = useMemo(
    () => loans.filter((l) => l.status === "Active" || l.status === "Approved").length,
    [loans],
  );

  const handleRepayInstallment = async (loan: ILoan) => {
    if (isRepaying) return;

    if (!repaymentWindow.isOpen) {
      toast.warning(repaymentWindow.message);
      return;
    }

    try {
      const res = await repayLoan({
        id: loan.id,
        amount: loan.monthlyInstallment,
      }).unwrap();
      toast.success(res.message || "Monthly installment paid successfully.");
      await refetchLoans();
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to process loan installment payment. Please check your account balance.";
      toast.danger(message);
    }
  };

  return (
    <CustomerBankingGuard>
      <div className="mx-auto max-w-7xl space-y-6">
      {/* 1. Header & Actions */}
      <CustomerLoanHeader
        totalLoans={loans.length}
        activeLoansCount={activeLoansCount}
        onOpenApplyModal={() => setIsApplyOpen(true)}
      />

      {/* 2. Repayment Window Status Alert Banner */}
      <CustomerLoanRepaymentBanner
        isOpen={repaymentWindow.isOpen}
        message={repaymentWindow.message}
      />

      {/* 3. Loading, Error, or Main Content */}
      {loansLoading ? (
        <CustomerLoanSkeleton />
      ) : loansError ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center space-y-3">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-(--text-primary)">
              Unable to Retrieve Loan Facilities
            </h2>
            <p className="text-xs text-(--text-secondary) max-w-md mx-auto">
              We experienced an error connecting to the credit assessment engine. Please retry or contact customer support.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetchLoans()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) px-4 py-2 text-xs font-semibold hover:bg-(--surface-secondary) transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry Query</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <CustomerLoanStats loans={loans} />

          {/* Loan Facilities List & Schedule */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <div>
                <h2 className="text-base font-bold text-(--text-primary)">
                  Financing Facilities &amp; Applications
                </h2>
                <p className="text-xs text-(--text-secondary)">
                  Track real-time underwriting status, outstanding balances, and monthly installment obligations.
                </p>
              </div>
              <span className="text-xs text-(--text-muted)">
                {loans.length} {loans.length === 1 ? "Record" : "Records"} Listed
              </span>
            </div>

            <CustomerLoanList
              loans={loans}
              isRepaymentWindowOpen={repaymentWindow.isOpen}
              isProcessingRepay={isRepaying}
              onViewSchedule={(loan) => setSelectedScheduleLoan(loan)}
              onRepayLoan={handleRepayInstallment}
              onOpenApplyModal={() => setIsApplyOpen(true)}
            />
          </div>
        </div>
      )}

      {/* Online Loan Application Modal */}
      <CustomerApplyLoanModal
        isOpen={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        onSuccess={() => {
          refetchLoans();
          toast.success("Loan application submitted successfully for review.");
        }}
      />

      {/* Loan Schedule & Amortization Modal */}
      <CustomerLoanDetailsModal
        isOpen={Boolean(selectedScheduleLoan)}
        loan={selectedScheduleLoan}
        transactions={transactions}
        onClose={() => setSelectedScheduleLoan(null)}
      />
      </div>
    </CustomerBankingGuard>
  );
}
