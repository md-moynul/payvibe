"use client";

import React from "react";
import { Avatar, AvatarFallback, Button, Chip } from "@heroui/react";
import {
  Calendar,
  Landmark,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import type { ICustomerWithAccount } from "@/components/customer/CustomersTable";

interface IStaffCustomerDetailsModalProps {
  customer: ICustomerWithAccount | null;
  onClose: () => void;
  onOpenAccount?: (customer: ICustomerWithAccount) => void;
  onViewAccount?: (accountId: string) => void;
}

export default function StaffCustomerDetailsModal({
  customer,
  onClose,
  onOpenAccount,
  onViewAccount,
}: IStaffCustomerDetailsModalProps) {
  if (!customer) return null;

  const hasAccount =
    customer.accountsCount > 0 || Boolean(customer.accountId);
  const initials = (customer.name || "CU")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-customer-details-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar size="md" variant="soft" color="accent">
              <AvatarFallback className="font-bold text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2
                id="staff-customer-details-title"
                className="text-base font-bold text-[var(--text-primary)]"
              >
                {customer.name}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-mono">
                Customer ID: {customer.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="Close customer details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          {/* Status & KYC Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
            <div className="flex items-center gap-2">
              {customer.kycVerified ? (
                <Chip
                  size="sm"
                  variant="soft"
                  color="success"
                  className="font-semibold gap-1"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KYC Verified</span>
                </Chip>
              ) : (
                <Chip
                  size="sm"
                  variant="soft"
                  color="warning"
                  className="font-semibold gap-1"
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KYC Pending (Admin Approval Required)</span>
                </Chip>
              )}
            </div>

            <Chip
              size="sm"
              variant="soft"
              color={customer.status === "Active" ? "success" : "danger"}
              className="font-semibold"
            >
              {customer.status}
            </Chip>
          </div>

          {/* Contact & Account Details */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Email</span>
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)] truncate">
                {customer.email || "—"}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Phone</span>
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {customer.phone || "Not provided"}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Total Balance</span>
              </dt>
              <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                ৳{Number(customer.totalBalance ?? 0).toLocaleString("en-BD")}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bank Accounts</span>
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {customer.accountsCount}{" "}
                {customer.accountStatus ? `(${customer.accountStatus})` : ""}
              </dd>
            </div>
          </dl>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Joined:{" "}
              {customer.joinedAt
                ? new Date(customer.joinedAt).toLocaleDateString("en-BD", {
                    dateStyle: "medium",
                  })
                : "—"}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] px-6 py-4">
          <Button
            size="sm"
            variant="outline"
            onPress={onClose}
            className="rounded-xl border-[var(--border)] font-semibold cursor-pointer"
          >
            Close
          </Button>

          {!hasAccount && customer.kycVerified && onOpenAccount && (
            <Button
              size="sm"
              variant="primary"
              onPress={() => {
                onClose();
                onOpenAccount(customer);
              }}
              className="rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold cursor-pointer"
            >
              <span className="text-white">Open Bank Account</span>
            </Button>
          )}

          {hasAccount && onViewAccount && (
            <Button
              size="sm"
              variant="primary"
              onPress={() => {
                const targetId = customer.accountId || customer.id;
                onClose();
                onViewAccount(targetId);
              }}
              className="rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold cursor-pointer"
            >
              <span className="text-white">View Linked Account</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
