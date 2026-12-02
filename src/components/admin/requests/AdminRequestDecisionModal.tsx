"use client";

import React, { useState } from "react";
import Link from "next/link";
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
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileText,
  Landmark,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  IDepositWithdrawalRequest,
  TRequestStatus,
} from "@/types/request.type";
import { useDecideRequestMutation } from "@/redux/features/request/request.api";

interface IAdminRequestDecisionModalProps {
  request: IDepositWithdrawalRequest | null;
  onClose: () => void;
  onSuccess?: (status: "Approved" | "Rejected") => void;
}

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function formatDateTime(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusColor(status: TRequestStatus | string) {
  switch (status) {
    case "Approved":
      return "success" as const;
    case "Rejected":
      return "danger" as const;
    default:
      return "warning" as const;
  }
}

function RequestDecisionInner({
  request,
  onClose,
  onSuccess,
}: {
  request: IDepositWithdrawalRequest;
  onClose: () => void;
  onSuccess?: (status: "Approved" | "Rejected") => void;
}) {
  const [step, setStep] = useState<"overview" | "confirm-approve" | "reject">(
    "overview",
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [decideRequest, { isLoading: isDeciding }] = useDecideRequestMutation();

  const isPending = request.status === "Pending";
  const isDeposit = request.type === "Deposit";
  const customerName = request.customerName || "Customer";

  const handleConfirmApprove = async () => {
    if (isDeciding || !isPending) return;
    setErrorMsg(null);
    try {
      const res = await decideRequest({
        id: request.id,
        status: "Approved",
      }).unwrap();
      toast.success(
        res.message || `${request.type} request approved successfully.`,
      );
      onSuccess?.("Approved");
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to approve request.";
      setErrorMsg(msg);
      toast.danger(msg);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeciding || !isPending) return;
    setErrorMsg(null);

    if (!rejectionReason.trim()) {
      setErrorMsg("Please provide a rejection reason.");
      return;
    }

    try {
      const res = await decideRequest({
        id: request.id,
        status: "Rejected",
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(res.message || "Request rejected.");
      onSuccess?.("Rejected");
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to reject request.";
      setErrorMsg(msg);
      toast.danger(msg);
    }
  };

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!isDeciding}
      isKeyboardDismissDisabled={isDeciding}
      onOpenChange={(open) => {
        if (!open && !isDeciding) onClose();
      }}
      className="bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-labelledby="admin-request-decision-title"
          className="w-full max-w-lg rounded-2xl border border-(--border) bg-(--surface) shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isDeposit
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            }`}
          >
            {isDeposit ? (
              <ArrowDownLeft className="h-5 w-5" />
            ) : (
              <ArrowUpRight className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="admin-request-decision-title"
                className="text-base font-bold text-foreground"
              >
                {request.type} Request Review
              </h2>
              <Chip
                size="sm"
                variant="soft"
                color={getStatusColor(request.status)}
                className="font-semibold text-[11px]"
              >
                {request.status}
              </Chip>
            </div>
            <p className="text-xs text-muted-foreground font-mono truncate">
              Request ID: {request.id}
            </p>
          </div>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={onClose}
          isDisabled={isDeciding}
          aria-label="Close request modal"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Scrollable Body */}
      <div className="space-y-4 p-6 overflow-y-auto">
        {errorMsg && (
          <Alert status="danger">
            <AlertIndicator />
            <AlertContent>
              <AlertTitle>{errorMsg}</AlertTitle>
            </AlertContent>
          </Alert>
        )}

        {/* Amount & Date Highlight */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Requested Amount
            </span>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {formatBdt(request.amount)}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Submitted Date
            </span>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{formatDateTime(request.createdAt)}</span>
            </p>
          </div>
        </div>

        {/* Customer & Account Details */}
        <div className="rounded-xl border border-border/70 bg-muted/10 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar size="sm" variant="soft" color="accent">
                <AvatarFallback className="text-xs font-bold">
                  {customerName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {customerName}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {request.customerEmail || "—"}
                </p>
              </div>
            </div>

            {request.accountId && (
              <Link
                href={`/dashboard/admin/accounts/${encodeURIComponent(request.accountId)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition shrink-0"
              >
                <Landmark className="h-3 w-3" />
                <span>View Account</span>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-border/50 pt-2.5 sm:grid-cols-2">
            <div>
              <span className="text-muted-foreground">Account Number</span>
              <p className="font-mono font-bold text-foreground mt-0.5">
                {request.accountNumber || "—"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Request Type</span>
              <p className="font-semibold text-foreground mt-0.5">
                {request.type}
              </p>
            </div>
          </div>

          {request.description && (
            <div className="border-t border-border/50 pt-2.5">
              <span className="text-muted-foreground">Customer Note</span>
              <p className="mt-0.5 text-foreground">{request.description}</p>
            </div>
          )}
        </div>

        {/* Processing History (if already processed) */}
        {!isPending && (
          <div className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span>Processing History</span>
            </div>
            {request.reviewedBy && (
              <p className="text-muted-foreground">
                Reviewed By:{" "}
                <span className="font-semibold text-foreground">
                  {request.reviewedBy}
                </span>
              </p>
            )}
            {request.updatedAt && (
              <p className="text-muted-foreground">
                Processed At: {formatDateTime(request.updatedAt)}
              </p>
            )}
            {request.transactionId && (
              <p className="text-muted-foreground">
                Ledger Transaction:{" "}
                <span className="font-mono font-semibold text-foreground">
                  {request.transactionId}
                </span>
              </p>
            )}
            {request.status === "Rejected" && request.rejectionReason && (
              <p className="text-rose-600 dark:text-rose-400 font-medium">
                Rejection Reason: {request.rejectionReason}
              </p>
            )}
          </div>
        )}

        {/* Decision Controls (only when Pending) */}
        {isPending && (
          <div className="rounded-xl border border-border/80 bg-muted/15 p-4 space-y-3">
            {step === "overview" && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Admin Decision
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="danger-soft"
                    isDisabled={isDeciding}
                    onPress={() => {
                      setErrorMsg(null);
                      setStep("reject");
                    }}
                    className="gap-1.5 font-semibold cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    isDisabled={isDeciding}
                    onPress={() => {
                      setErrorMsg(null);
                      setStep("confirm-approve");
                    }}
                    className="gap-1.5 font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve {request.type}</span>
                  </Button>
                </div>
              </div>
            )}

            {step === "confirm-approve" && (
              <div className="space-y-3">
                <Alert status="warning">
                  <AlertIndicator />
                  <AlertContent>
                    <AlertTitle>
                      Confirm Atomic {request.type} Approval
                    </AlertTitle>
                    <AlertDescription className="mt-0.5">
                      {isDeposit
                        ? `Approving will atomically credit ${formatBdt(request.amount)} to account ${request.accountNumber} once and record a Deposit ledger entry.`
                        : `Approving will atomically debit ${formatBdt(request.amount)} from account ${request.accountNumber} once (subject to minimum balance) and record a Withdrawal ledger entry.`}
                    </AlertDescription>
                  </AlertContent>
                </Alert>

                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    isDisabled={isDeciding}
                    onPress={() => setStep("overview")}
                    className="cursor-pointer"
                  >
                    Back
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    isDisabled={isDeciding}
                    onPress={handleConfirmApprove}
                    className="gap-1.5 font-semibold cursor-pointer"
                  >
                    {isDeciding ? (
                      <>
                        <Spinner size="sm" color="current" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Confirm Approve</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {step === "reject" && (
              <form onSubmit={handleConfirmReject} className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-request-reject-reason"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Rejection Reason (Required)
                  </label>
                  <textarea
                    id="admin-request-reject-reason"
                    rows={3}
                    required
                    maxLength={300}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Specify why this request is rejected (balance will not be modified)..."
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
                      setStep("overview");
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

export default function AdminRequestDecisionModal({
  request,
  onClose,
  onSuccess,
}: IAdminRequestDecisionModalProps) {
  if (!request) return null;

  return (
    <RequestDecisionInner
      key={`${request.id}-${request.status}`}
      request={request}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
