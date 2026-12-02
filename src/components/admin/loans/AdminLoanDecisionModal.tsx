"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Button,
  Chip,
  Modal,
  Spinner,
  toast,
} from "@heroui/react";
import {
  CheckCircle2,
  FileText,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  IApplicantInfoPayload,
  ILoan,
  TLoanStatus,
} from "@/types/loan.type";
import { useGetAccountsQuery } from "@/redux/features/account/account.api";
import { useDecideLoanMutation } from "@/redux/features/loan/loan.api";

interface IAdminLoanDecisionModalProps {
  loan: ILoan | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getLoanStatusColor(status: TLoanStatus | string) {
  switch (status) {
    case "Approved":
    case "Active":
    case "Completed":
      return "success" as const;
    case "Under Review":
      return "accent" as const;
    case "Rejected":
      return "danger" as const;
    default:
      return "warning" as const;
  }
}

function LoanDecisionInner({
  loan,
  onClose,
  onSuccess,
}: {
  loan: ILoan;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [decisionStep, setDecisionStep] = useState<
    "overview" | "confirm-approve" | "reject-form"
  >("overview");
  const [rejectionReason, setRejectionReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [applicantInfo, setApplicantInfo] =
    useState<IApplicantInfoPayload | null>(null);
  const [infoLoading, setInfoLoading] = useState(true);
  const [infoError, setInfoError] = useState(false);
  const [infoRetryCount, setInfoRetryCount] = useState(0);
  const [selectedAccountId, setSelectedAccountId] = useState(
    loan.accountId || "",
  );
  const [isCheckingAccount, setIsCheckingAccount] = useState(false);
  const [confirmedAccountStatus, setConfirmedAccountStatus] = useState<
    string | null
  >(null);

  const [decideLoan, { isLoading: isDeciding }] = useDecideLoanMutation();
  const {
    data: accountsResponse,
    isFetching: isLoadingAccounts,
    refetch: refetchAccounts,
  } = useGetAccountsQuery();

  const applicantAccounts = useMemo(() => {
    const customerId = String(loan.customerId ?? "").trim();
    const customerEmail = String(
      loan.customerEmail ?? applicantInfo?.applicant.email ?? "",
    )
      .trim()
      .toLowerCase();

    return (accountsResponse?.data ?? []).filter((account) => {
      const ownerId = String(account.ownerId ?? "").trim();
      const ownerEmail = String(account.ownerEmail ?? "")
        .trim()
        .toLowerCase();
      if (customerId) {
        return (
          ownerId === customerId ||
          (!ownerId && Boolean(customerEmail) && ownerEmail === customerEmail)
        );
      }
      return Boolean(customerEmail) && ownerEmail === customerEmail;
    });
  }, [
    accountsResponse,
    applicantInfo?.applicant.email,
    loan.customerEmail,
    loan.customerId,
  ]);

  useEffect(() => {
    let active = true;
    async function loadApplicantInfo() {
      setInfoLoading(true);
      setInfoError(false);
      setApplicantInfo(null);
      setConfirmedAccountStatus(null);
      try {
        const accountQuery = selectedAccountId
          ? `?accountId=${encodeURIComponent(selectedAccountId)}`
          : "";
        const res = await fetch(
          `/api/loans/${encodeURIComponent(loan.id)}/applicant-info${accountQuery}`,
        );
        const json = await res.json();
        const lastLoan = json?.data?.lastLoan;
        if (
          !res.ok ||
          !json?.success ||
          typeof json.data !== "object" ||
          json.data === null ||
          !("lastLoan" in json.data) ||
          (lastLoan !== null &&
            (typeof lastLoan !== "object" ||
              typeof lastLoan.repaymentTimeliness !== "string"))
        ) {
          throw new Error("Applicant information request failed.");
        }
        if (active) {
          const applicantData = json.data as IApplicantInfoPayload;
          setApplicantInfo(applicantData);
        }
      } catch {
        if (active) setInfoError(true);
      } finally {
        if (active) setInfoLoading(false);
      }
    }
    loadApplicantInfo();
    return () => {
      active = false;
    };
  }, [loan.id, loan.accountId, selectedAccountId, infoRetryCount]);

  const canDecide =
    loan.status === "Pending" || loan.status === "Under Review";
  const applicantName =
    applicantInfo?.applicant?.name || loan.customerName || "Applicant";
  const applicantEmail =
    applicantInfo?.applicant?.email || loan.customerEmail || "—";
  const accountId =
    selectedAccountId || applicantInfo?.account?.id || loan.accountId;
  const listedAccount = applicantAccounts.find(
    (account) => account.id === accountId,
  );
  const applicantInfoAccount =
    accountId && applicantInfo?.account?.id === accountId
      ? applicantInfo.account
      : null;
  const accountNumber =
    listedAccount?.accountNumber ||
    applicantInfoAccount?.accountNumber ||
    (accountId === loan.accountId ? loan.accountNumber : undefined) ||
    "No Account";
  const accountStatus =
    confirmedAccountStatus ||
    listedAccount?.status ||
    applicantInfoAccount?.status ||
    (accountId === loan.accountId ? loan.accountStatus : undefined) ||
    "N/A";
  const activeAccounts = applicantAccounts.filter(
    (account) => account.status === "Active",
  );
  const hasActiveAccount =
    Boolean(accountId) &&
    accountNumber !== "No Account" &&
    accountStatus === "Active";
  const isAccountSelectionDisabled =
    isDeciding ||
    isCheckingAccount ||
    isLoadingAccounts ||
    (activeAccounts.length <= 1 && activeAccounts[0]?.id === accountId);

  const handleConfirmApprove = async () => {
    if (isDeciding || isCheckingAccount || !canDecide) return;
    setErrorMsg(null);
    if (!accountId) {
      const message = "An active disbursement account is required.";
      setErrorMsg(message);
      toast.danger(message);
      return;
    }

    setIsCheckingAccount(true);
    try {
      const accountResponse = await fetch(
        `/api/accounts/${encodeURIComponent(accountId)}`,
        { cache: "no-store" },
      );
      const accountPayload = (await accountResponse.json()) as {
        success?: boolean;
        message?: string;
        data?: { id?: string; status?: string };
      };
      if (
        !accountResponse.ok ||
        accountPayload.success !== true ||
        accountPayload.data?.id?.toLowerCase() !== accountId.toLowerCase()
      ) {
        throw new Error(
          accountPayload.message ||
            "Unable to verify the selected disbursement account.",
        );
      }

      const latestStatus = accountPayload.data.status ?? "Unknown";
      setConfirmedAccountStatus(latestStatus);
      if (latestStatus !== "Active") {
        const message = `The selected account is no longer Active (current status: ${latestStatus}).`;
        setErrorMsg(message);
        toast.danger(message);
        setDecisionStep("overview");
        return;
      }

      const res = await decideLoan({
        id: loan.id,
        status: "Approved",
        accountId,
      }).unwrap();
      toast.success(
        res.message ||
          `Loan approved and ${formatBdt(loan.requestedAmount)} disbursed.`,
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        (err instanceof Error
          ? err.message
          : "Failed to approve and disburse loan.");
      setErrorMsg(msg);
      toast.danger(msg);
    } finally {
      setIsCheckingAccount(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeciding || !canDecide) return;
    setErrorMsg(null);

    if (!rejectionReason.trim()) {
      setErrorMsg("Rejection reason is required.");
      return;
    }

    try {
      const res = await decideLoan({
        id: loan.id,
        status: "Rejected",
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(res.message || "Loan application rejected.");
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to reject loan application.";
      setErrorMsg(msg);
      toast.danger(msg);
    }
  };

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!isDeciding && !isCheckingAccount}
      isKeyboardDismissDisabled={isDeciding || isCheckingAccount}
      onOpenChange={(open) => {
        if (!open && !isDeciding && !isCheckingAccount) onClose();
      }}
      className="bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-labelledby="admin-loan-decision-title"
          className="w-full max-w-2xl rounded-2xl border border-(--border) bg-(--surface) shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar size="md" variant="soft" color="accent">
            <AvatarFallback className="font-bold text-sm">
              {applicantName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="admin-loan-decision-title"
                className="text-base font-bold text-foreground truncate"
              >
                {loan.loanType} Review
              </h2>
              <Chip
                size="sm"
                variant="soft"
                color={getLoanStatusColor(loan.status)}
                className="font-semibold text-[11px]"
              >
                {loan.status}
              </Chip>
            </div>
            <p className="text-xs text-muted-foreground font-mono truncate">
              Loan ID: {loan.id} • Applied {formatDate(loan.createdAt)}
            </p>
          </div>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={onClose}
          isDisabled={isDeciding || isCheckingAccount}
          aria-label="Close loan review modal"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Scrollable Body */}
      <div className="space-y-5 p-6 overflow-y-auto">
        {errorMsg && (
          <Alert status="danger">
            <AlertIndicator />
            <AlertContent>
              <AlertTitle>{errorMsg}</AlertTitle>
            </AlertContent>
          </Alert>
        )}

        {/* Financial Terms Summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border/70 bg-muted/15 p-3">
            <span className="text-[11px] font-medium text-muted-foreground">
              Requested Amount
            </span>
            <p className="mt-1 text-base font-bold text-foreground tabular-nums">
              {formatBdt(loan.requestedAmount)}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/15 p-3">
            <span className="text-[11px] font-medium text-muted-foreground">
              Interest &amp; Term
            </span>
            <p className="mt-1 text-sm font-bold text-foreground tabular-nums">
              {loan.interestRate ?? 10}% • {loan.durationMonths}m
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/15 p-3">
            <span className="text-[11px] font-medium text-muted-foreground">
              Monthly EMI
            </span>
            <p className="mt-1 text-sm font-bold text-foreground tabular-nums">
              {formatBdt(loan.monthlyInstallment ?? 0)}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/15 p-3">
            <span className="text-[11px] font-medium text-muted-foreground">
              Remaining Balance
            </span>
            <p className="mt-1 text-sm font-bold text-foreground tabular-nums">
              {formatBdt(loan.remainingBalance ?? loan.totalPayable ?? 0)}
            </p>
          </div>
        </div>

        {/* Applicant & Account Details */}
        <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
              <UserCheck className="h-3.5 w-3.5 text-primary" />
              <span>Applicant &amp; Disbursement Account</span>
            </span>
            {infoLoading && <Spinner size="sm" color="accent" />}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <span className="text-muted-foreground">Applicant Name</span>
              <p className="font-semibold text-foreground mt-0.5">
                {applicantName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {applicantEmail}
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">Disbursement Account</span>
              <p className="font-mono font-semibold text-foreground mt-0.5">
                {accountNumber}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Status: {accountStatus}
                {listedAccount || applicantInfoAccount
                  ? ` • Bal: ${formatBdt(
                      listedAccount?.balance ?? applicantInfoAccount?.balance ?? 0,
                    )}`
                  : ""}
              </p>
              {canDecide && (activeAccounts.length > 0 || listedAccount) && (
                <div className="mt-2 space-y-1">
                  <label
                    htmlFor={`loan-disbursement-account-${loan.id}`}
                    className="block text-[11px] font-medium text-muted-foreground"
                  >
                    Disbursement account
                  </label>
                  <select
                    id={`loan-disbursement-account-${loan.id}`}
                    value={accountId || ""}
                    disabled={isAccountSelectionDisabled}
                    onChange={(event) => {
                      setErrorMsg(null);
                      setSelectedAccountId(event.target.value);
                    }}
                    className="h-9 w-full rounded-lg border border-(--border) bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {!accountId && (
                      <option value="" disabled>
                        Select an active account
                      </option>
                    )}
                    {listedAccount && listedAccount.status !== "Active" && (
                      <option value={listedAccount.id} disabled>
                        {listedAccount.accountNumber} — {listedAccount.status}
                        {" (not eligible)"}
                      </option>
                    )}
                    {accountId && !listedAccount && (
                      <option value={accountId} disabled>
                        {accountNumber} — {accountStatus} (unavailable)
                      </option>
                    )}
                    {activeAccounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.accountNumber} — {account.accountType}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <span className="text-muted-foreground">
                Employment &amp; Monthly Income
              </span>
              <p className="font-semibold text-foreground mt-0.5">
                {loan.employmentStatus || "—"} •{" "}
                {formatBdt(loan.monthlyIncome ?? 0)}/mo
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Repayment History (Prior Loans)
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <p className="font-semibold text-foreground">
                  {infoLoading
                    ? "Loading repayment history..."
                    : infoError
                      ? "Repayment history unavailable"
                      : applicantInfo?.lastLoan === null
                        ? "No Previous Loan"
                        : applicantInfo?.lastLoan?.repaymentTimeliness ??
                          "Repayment history unavailable"}
                </p>
                {infoError && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setInfoRetryCount((count) => count + 1)}
                  >
                    Retry
                  </Button>
                )}
              </div>
            </div>
          </div>

          {loan.description && (
            <div className="border-t border-border/50 pt-2.5 text-xs">
              <span className="text-muted-foreground font-medium">
                Loan Purpose:
              </span>
              <p className="mt-0.5 text-foreground">{loan.description}</p>
            </div>
          )}

          {loan.staffNotes && (
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2.5 text-xs">
              <span className="font-semibold text-blue-700 dark:text-blue-300">
                Bank Staff Review Notes:
              </span>
              <p className="mt-0.5 text-foreground">{loan.staffNotes}</p>
            </div>
          )}
        </div>

        {/* Existing Decision Metadata (if already processed) */}
        {!canDecide && (
          <div className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span>Decision Record</span>
            </div>
            {loan.status === "Rejected" ? (
              <p className="text-rose-600 dark:text-rose-400 font-medium">
                Rejection Reason:{" "}
                {loan.rejectionReason || "Rejected by Admin review."}
              </p>
            ) : (
              <div className="space-y-1 text-muted-foreground">
                <p>
                  Disbursement Status:{" "}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Disbursed ({formatBdt(loan.requestedAmount)})
                  </span>
                </p>
                {loan.disbursementTransactionId && (
                  <p>
                    Ledger Transaction ID:{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {loan.disbursementTransactionId}
                    </span>
                  </p>
                )}
                {loan.approvedAt && (
                  <p>Approved Date: {formatDate(loan.approvedAt)}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Admin Decision Workflow (only for Pending / Under Review) */}
        {canDecide && (
          <div className="rounded-xl border border-border/80 bg-muted/15 p-4 space-y-4">
            {decisionStep === "overview" && (
              <>
                {!hasActiveAccount && !infoLoading && (
                  <Alert status="warning">
                    <AlertIndicator />
                    <AlertContent>
                      <AlertTitle>Active Bank Account Required</AlertTitle>
                      <AlertDescription className="mt-0.5">
                        Approval and disbursement require an Active customer
                        bank account. Current account status: {accountStatus}.
                      </AlertDescription>
                    </AlertContent>
                    <Button
                      size="sm"
                      variant="outline"
                      isDisabled={
                        isLoadingAccounts || infoLoading || isCheckingAccount
                      }
                      onPress={() => {
                        setConfirmedAccountStatus(null);
                        setInfoRetryCount((count) => count + 1);
                        refetchAccounts();
                      }}
                    >
                      Recheck account status
                    </Button>
                  </Alert>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Admin Credit Decision
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="danger-soft"
                      isDisabled={isDeciding}
                      onPress={() => {
                        setErrorMsg(null);
                        setDecisionStep("reject-form");
                      }}
                      className="gap-1.5 font-semibold cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject Application</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="primary"
                      isDisabled={
                        isDeciding || isCheckingAccount || !hasActiveAccount
                      }
                      onPress={() => {
                        setErrorMsg(null);
                        setDecisionStep("confirm-approve");
                      }}
                      className="gap-1.5 font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve &amp; Disburse</span>
                    </Button>
                  </div>
                </div>
              </>
            )}

            {decisionStep === "confirm-approve" && (
              <div className="space-y-3">
                <Alert status="warning">
                  <AlertIndicator />
                  <AlertContent>
                    <AlertTitle>Confirm Atomic Loan Disbursement</AlertTitle>
                    <AlertDescription className="mt-0.5">
                      Approving this application will atomically transition the
                      loan to <strong>Active</strong>, credit{" "}
                      <strong>{formatBdt(loan.requestedAmount)}</strong> to
                      account <strong className="font-mono">{accountNumber}</strong>
                      , and record an immutable Loan Disbursement ledger entry.
                    </AlertDescription>
                  </AlertContent>
                </Alert>

                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    isDisabled={isDeciding || isCheckingAccount}
                    onPress={() => setDecisionStep("overview")}
                    className="cursor-pointer"
                  >
                    Back
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    isDisabled={isDeciding || isCheckingAccount}
                    onPress={handleConfirmApprove}
                    className="gap-1.5 font-semibold cursor-pointer"
                  >
                    {isDeciding ? (
                      <>
                        <Spinner size="sm" color="current" />
                        <span>Disbursing...</span>
                      </>
                    ) : isCheckingAccount ? (
                      <>
                        <Spinner size="sm" color="current" />
                        <span>Verifying account...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Confirm Approve &amp; Disburse</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {decisionStep === "reject-form" && (
              <form onSubmit={handleConfirmReject} className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="loan-rejection-reason"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Rejection Reason (Required)
                  </label>
                  <textarea
                    id="loan-rejection-reason"
                    rows={3}
                    required
                    maxLength={300}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide the credit risk or eligibility reason for rejecting this application..."
                    className="w-full rounded-xl border border-(--border) bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isDisabled={isDeciding}
                    onPress={() => {
                      setDecisionStep("overview");
                      setRejectionReason("");
                      setErrorMsg(null);
                    }}
                    className="cursor-pointer"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    variant="danger-soft"
                    isDisabled={isDeciding}
                    className="gap-1.5 font-semibold cursor-pointer"
                  >
                    {isDeciding ? (
                      <>
                        <Spinner size="sm" color="current" />
                        <span>Rejecting...</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Confirm Reject</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export default function AdminLoanDecisionModal({
  loan,
  onClose,
  onSuccess,
}: IAdminLoanDecisionModalProps) {
  if (!loan) return null;

  return (
    <LoanDecisionInner
      key={`${loan.id}-${loan.status}`}
      loan={loan}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
