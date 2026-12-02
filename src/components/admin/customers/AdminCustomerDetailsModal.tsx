"use client";

import React, { useState } from "react";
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
  Calendar,
  CheckCircle2,
  Landmark,
  Mail,
  Phone,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Wallet,
  X,
} from "lucide-react";
import type { ICustomer, TCustomerStatus } from "@/types/customer.type";
import {
  useUpdateCustomerKycMutation,
  useUpdateCustomerStatusMutation,
} from "@/redux/features/customer";

interface IAdminCustomerDetailsModalProps {
  customer: ICustomer | null;
  onClose: () => void;
  onSuccess?: () => void;
  onKycConflict?: () => void;
  onOpenAccount?: (customer: ICustomer) => void;
  onViewAccount?: (accountId: string) => void;
}

function formatBdt(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function getProfileStatusColor(status: TCustomerStatus) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Flagged":
      return "warning" as const;
    case "Inactive":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

function isKycReviewConflict(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("status" in error)) return false;
  return error.status === 409;
}

function CustomerDetailsInner({
  customer,
  onClose,
  onSuccess,
  onKycConflict,
  onOpenAccount,
  onViewAccount,
}: Omit<IAdminCustomerDetailsModalProps, "customer"> & {
  customer: ICustomer;
}) {
  const [kycMode, setKycMode] = useState<"view" | "reject">("view");
  const [rejectionReason, setRejectionReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [updateCustomerKyc, { isLoading: isUpdatingKyc }] =
    useUpdateCustomerKycMutation();
  const [updateCustomerStatus, { isLoading: isUpdatingStatus }] =
    useUpdateCustomerStatusMutation();

  const isBusy = isUpdatingKyc || isUpdatingStatus;
  const kycStatus =
    customer.kycStatus || (customer.kycVerified ? "Verified" : "Pending");
  const hasAccount =
    customer.accountsCount > 0 || Boolean(customer.accountId);

  const initials = (customer.name || "CU")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleApproveKyc = async () => {
    if (isBusy) return;
    setErrorMsg(null);
    try {
      await updateCustomerKyc({
        id: customer.id,
        expectedKycVersion: customer.kycVersion ?? 0,
        kycVerified: true,
        kycStatus: "Verified",
      }).unwrap();
      toast.success(`KYC verified for ${customer.name}.`);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to approve customer KYC.";
      if (isKycReviewConflict(err)) {
        onSuccess?.();
        onKycConflict?.();
        setErrorMsg(
          `${msg} The current review is being refreshed. Please review it before trying again.`,
        );
      } else {
        setErrorMsg(msg);
      }
    }
  };

  const handleRejectKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy || kycStatus === "Rejected") return;
    setErrorMsg(null);

    if (!rejectionReason.trim()) {
      setErrorMsg("Please provide a clear rejection reason.");
      return;
    }

    try {
      await updateCustomerKyc({
        id: customer.id,
        expectedKycVersion: customer.kycVersion ?? 0,
        kycVerified: false,
        kycStatus: "Rejected",
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(`KYC rejected for ${customer.name}.`);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to reject customer KYC.";
      if (isKycReviewConflict(err)) {
        onSuccess?.();
        onKycConflict?.();
        setErrorMsg(
          `${msg} The current review is being refreshed; your rejection draft has been preserved.`,
        );
      } else {
        setErrorMsg(msg);
      }
    }
  };

  const handleStatusChange = async (nextStatus: TCustomerStatus) => {
    if (isBusy || customer.status === nextStatus) return;
    setErrorMsg(null);
    try {
      await updateCustomerStatus({
        id: customer.id,
        status: nextStatus,
      }).unwrap();
      toast.success(`Customer status updated to ${nextStatus}.`);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update customer status.";
      setErrorMsg(msg);
    }
  };

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!isBusy}
      isKeyboardDismissDisabled={isBusy}
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
      className="bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-labelledby="admin-customer-details-title"
          className="w-full max-w-xl rounded-2xl border border-(--border) bg-(--surface) shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-6 py-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar size="md" variant="soft" color="accent">
            <AvatarFallback className="font-bold text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h2
              id="admin-customer-details-title"
              className="text-base font-bold text-foreground truncate"
            >
              {customer.name}
            </h2>
            <p className="text-xs text-muted-foreground font-mono truncate">
              ID: {customer.id}
            </p>
          </div>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={onClose}
          isDisabled={isBusy}
          aria-label="Close customer details"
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

        {/* KYC & Profile Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 p-4">
          <div className="flex items-center gap-2">
            {kycStatus === "Verified" ? (
              <Chip
                size="sm"
                variant="soft"
                color="success"
                className="font-semibold gap-1"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>KYC Verified</span>
              </Chip>
            ) : kycStatus === "Rejected" ? (
              <Chip
                size="sm"
                variant="soft"
                color="danger"
                className="font-semibold gap-1"
              >
                <ShieldX className="h-3.5 w-3.5" />
                <span>KYC Rejected</span>
              </Chip>
            ) : (
              <Chip
                size="sm"
                variant="soft"
                color="warning"
                className="font-semibold gap-1"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>KYC Pending Review</span>
              </Chip>
            )}
          </div>

          <Chip
            size="sm"
            variant="soft"
            color={getProfileStatusColor(customer.status)}
            className="font-semibold"
          >
            Profile: {customer.status}
          </Chip>
        </div>

        {/* Rejection Reason Display (if rejected) */}
        {kycStatus === "Rejected" && customer.kycRejectionReason && (
          <Alert status="danger">
            <AlertIndicator />
            <AlertContent>
              <AlertTitle>Previous KYC Rejection Reason</AlertTitle>
              <AlertDescription className="mt-0.5">
                {customer.kycRejectionReason}
              </AlertDescription>
            </AlertContent>
          </Alert>
        )}

        {/* Submitted Profile Details */}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-border/60 bg-muted/10 p-3.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Mail className="h-3.5 w-3.5" />
              <span>Email Address</span>
            </dt>
            <dd className="mt-1 font-semibold text-foreground break-all">
              {customer.email}
            </dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/10 p-3.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Phone className="h-3.5 w-3.5" />
              <span>Phone Number</span>
            </dt>
            <dd className="mt-1 font-semibold text-foreground">
              {customer.phone || "—"}
            </dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/10 p-3.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Calendar className="h-3.5 w-3.5" />
              <span>Registration Date</span>
            </dt>
            <dd className="mt-1 font-semibold text-foreground">
              {customer.joinedAt}
            </dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/10 p-3.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Wallet className="h-3.5 w-3.5" />
              <span>Linked Bank Account</span>
            </dt>
            <dd className="mt-1 font-semibold text-foreground">
              {hasAccount ? (
                customer.accountNumber || "Account opened"
              ) : (
                <span className="text-muted-foreground">No account opened</span>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/10 p-3.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Wallet className="h-3.5 w-3.5" />
              <span>Total balance across accounts</span>
            </dt>
            <dd className="mt-1 font-semibold text-foreground tabular-nums">
              {formatBdt(customer.totalBalance)}
            </dd>
          </div>
        </dl>

        {/* KYC Review Governance Section */}
        <div className="rounded-xl border border-border/80 bg-muted/15 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Admin KYC Governance
            </h3>
            {customer.kycReviewedAt && (
              <span className="text-[11px] text-muted-foreground">
                Reviewed: {customer.kycReviewedAt.slice(0, 10)}
              </span>
            )}
          </div>

          {kycMode === "reject" ? (
            <form onSubmit={handleRejectKyc} className="space-y-3">
              {kycStatus === "Rejected" && (
                <Alert status="warning">
                  <AlertIndicator />
                  <AlertContent>
                    <AlertTitle>
                      This customer&apos;s KYC is already rejected. Your draft
                      is preserved, but another rejection is unavailable.
                    </AlertTitle>
                  </AlertContent>
                </Alert>
              )}
              <div className="space-y-1.5">
                <label
                  htmlFor="kyc-rejection-reason"
                  className="block text-xs font-semibold text-foreground"
                >
                  Rejection Reason (Required)
                </label>
                <textarea
                  id="kyc-rejection-reason"
                  rows={3}
                  required
                  maxLength={300}
                  disabled={isUpdatingKyc}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Specify why the KYC verification is rejected (e.g., incomplete phone/identity verification)..."
                  className="w-full rounded-xl border border-(--border) bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isDisabled={isBusy}
                  onPress={() => {
                    setKycMode("view");
                    setRejectionReason("");
                    setErrorMsg(null);
                  }}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="danger-soft"
                  isDisabled={isBusy || kycStatus === "Rejected"}
                  className="gap-1.5 font-semibold cursor-pointer"
                >
                  {isUpdatingKyc ? (
                    <>
                      <Spinner size="sm" color="current" />
                      <span>Rejecting...</span>
                    </>
                  ) : (
                    <>
                      <ShieldX className="h-3.5 w-3.5" />
                      <span>Confirm Reject KYC</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {kycStatus !== "Verified" && (
                <Button
                  size="sm"
                  variant="primary"
                  isDisabled={isBusy}
                  onPress={handleApproveKyc}
                  className="gap-1.5 font-semibold cursor-pointer"
                >
                  {isUpdatingKyc ? (
                    <Spinner size="sm" color="current" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Approve KYC</span>
                </Button>
              )}

              {kycStatus !== "Rejected" && (
                <Button
                  size="sm"
                  variant="danger-soft"
                  isDisabled={isBusy}
                  onPress={() => {
                    setErrorMsg(null);
                    setKycMode("reject");
                  }}
                  className="gap-1.5 font-semibold cursor-pointer"
                >
                  <ShieldX className="h-3.5 w-3.5" />
                  <span>Reject KYC</span>
                </Button>
              )}

              {kycStatus === "Verified" && !hasAccount && onOpenAccount && (
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={isBusy}
                  onPress={() => {
                    onClose();
                    onOpenAccount(customer);
                  }}
                  className="gap-1.5 font-semibold text-primary cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Open Bank Account</span>
                </Button>
              )}

              {hasAccount && customer.accountId && onViewAccount && (
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={isBusy}
                  onPress={() => {
                    onClose();
                    onViewAccount(customer.accountId!);
                  }}
                  className="gap-1.5 font-semibold cursor-pointer"
                >
                  <Landmark className="h-3.5 w-3.5" />
                  <span>View Linked Account</span>
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Profile Status Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
          <span className="text-xs font-medium text-muted-foreground">
            Profile Governance Status:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["Active", "Inactive", "Flagged"] as TCustomerStatus[]).map(
              (st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={customer.status === st ? "primary" : "outline"}
                  isDisabled={isBusy || customer.status === st}
                  onPress={() => handleStatusChange(st)}
                  className="h-7 px-2.5 text-[11px] font-semibold cursor-pointer"
                >
                  {st}
                </Button>
              ),
            )}
          </div>
        </div>
      </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export default function AdminCustomerDetailsModal({
  customer,
  onClose,
  onSuccess,
  onKycConflict,
  onOpenAccount,
  onViewAccount,
}: IAdminCustomerDetailsModalProps) {
  if (!customer) return null;

  return (
    <CustomerDetailsInner
      key={customer.id}
      customer={customer}
      onClose={onClose}
      onSuccess={onSuccess}
      onKycConflict={onKycConflict}
      onOpenAccount={onOpenAccount}
      onViewAccount={onViewAccount}
    />
  );
}
