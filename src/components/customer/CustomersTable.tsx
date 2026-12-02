"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  AvatarFallback,
  Button,
  Chip,
  Card,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@heroui/react";
import {
  Mail,
  Phone,
  PlusCircle,
  Eye,
  Pencil,
  Snowflake,
  ShieldCheck,
  UserCheck,
  UserX,
  Flag,
} from "lucide-react";
import type { IDummyCustomer } from "./CustomerStatsGrid";
import type { TAccountStatus } from "@/types/account.type";
import type { TCustomerStatus } from "@/types/customer.type";

export interface ICustomerWithAccount extends IDummyCustomer {
  accountId?: string;
  accountStatus?: TAccountStatus;
  kycVersion?: number;
}

interface ICustomersTableProps {
  customers: ICustomerWithAccount[];
  canApproveKyc?: boolean;
  isUpdatingKyc?: boolean;
  canUpdateCustomerStatus?: boolean;
  isUpdatingStatus?: boolean;
  onQuickCreateAccount?: (customer: ICustomerWithAccount) => void;
  onEditAccount?: (customer: ICustomerWithAccount) => void;
  onFreezeAccount?: (customer: ICustomerWithAccount) => void;
  onApproveKyc?: (customer: ICustomerWithAccount) => void;
  onUpdateCustomerStatus?: (
    customer: ICustomerWithAccount,
    status: TCustomerStatus,
  ) => void;
  onViewDetails?: (customer: ICustomerWithAccount) => void;
  headerVariant?: "default" | "primary";
}

export default function CustomersTable({
  customers,
  canApproveKyc = false,
  isUpdatingKyc = false,
  canUpdateCustomerStatus = false,
  isUpdatingStatus = false,
  onQuickCreateAccount,
  onEditAccount,
  onFreezeAccount,
  onApproveKyc,
  onUpdateCustomerStatus,
  onViewDetails,
  headerVariant = "default",
}: ICustomersTableProps) {
  const router = useRouter();

  if (customers.length === 0) {
    return (
      <Card className="border border-dashed border-border bg-card p-10 text-center">
        <p className="text-sm font-medium text-foreground">
          No matching customers found
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try a different search keyword or register a new customer.
        </p>
      </Card>
    );
  }

  const handleViewDetails = (customer: ICustomerWithAccount) => {
    if (onViewDetails) {
      onViewDetails(customer);
      return;
    }
    const targetRouteId = customer.accountId || customer.id;
    router.push(`/dashboard/admin/accounts/${targetRouteId}`);
  };

  const isPrimaryHeader = headerVariant === "primary";

  return (
    <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr
              className={
                isPrimaryHeader
                  ? "bg-[#635BFF] text-white text-[11px] font-semibold uppercase tracking-wider"
                  : "border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              }
            >
              <th className="px-5 py-3.5 whitespace-nowrap">Customer</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Contact</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Verification</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Total Balance</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Status</th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {customers.map((customer) => {
              const hasBankAccount =
                customer.accountsCount > 0 || Boolean(customer.accountId);
              const isFrozen = customer.accountStatus === "Frozen";

              return (
                <tr key={customer.id} className="transition hover:bg-muted/30">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar size="sm" variant="soft" color="accent">
                        <AvatarFallback className="font-bold text-xs">
                          {customer.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">
                          {customer.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Joined {customer.joinedAt}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{customer.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5" />
                        <span>{customer.phone}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <Chip
                      size="sm"
                      variant="soft"
                      color={customer.kycVerified ? "success" : "warning"}
                      className="font-medium"
                    >
                      {customer.kycVerified ? "Verified" : "Pending"}
                    </Chip>
                  </td>

                  <td className="px-5 py-4 font-semibold text-foreground">
                    ৳{customer.totalBalance.toLocaleString("en-BD")}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1 items-start">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={
                          customer.status === "Active"
                            ? "success"
                            : customer.status === "Flagged"
                              ? "danger"
                              : "default"
                        }
                        className="font-medium"
                      >
                        {customer.status}
                      </Chip>
                      {isFrozen && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                          <Snowflake className="h-2.5 w-2.5" />
                          Account Frozen
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      {canApproveKyc && !customer.kycVerified && (
                        <Button
                          size="sm"
                          variant="outline"
                          isDisabled={isUpdatingKyc}
                          onPress={() => onApproveKyc?.(customer)}
                          className="gap-1.5 font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Approve KYC</span>
                        </Button>
                      )}

                      {canUpdateCustomerStatus && customer.status !== "Active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          isDisabled={isUpdatingStatus}
                          onPress={() =>
                            onUpdateCustomerStatus?.(customer, "Active")
                          }
                          className="gap-1.5 font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Activate</span>
                        </Button>
                      )}

                      {canUpdateCustomerStatus &&
                        customer.status !== "Inactive" && (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={isUpdatingStatus}
                            onPress={() =>
                              onUpdateCustomerStatus?.(customer, "Inactive")
                            }
                            className="gap-1.5 font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Deactivate</span>
                          </Button>
                        )}

                      {canUpdateCustomerStatus &&
                        customer.status !== "Flagged" && (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={isUpdatingStatus}
                            onPress={() =>
                              onUpdateCustomerStatus?.(customer, "Flagged")
                            }
                            className="gap-1.5 font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
                          >
                            <Flag className="h-3.5 w-3.5" />
                            <span>Flag</span>
                          </Button>
                        )}

                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => handleViewDetails(customer)}
                        className="gap-1.5 font-medium"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </Button>

                      {hasBankAccount ? (
                        <>
                          {onEditAccount && (
                            <Button
                              size="sm"
                              variant="outline"
                              onPress={() => onEditAccount(customer)}
                              className="gap-1.5 font-medium"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </Button>
                          )}

                          {onFreezeAccount && (
                            <Button
                              size="sm"
                              variant="outline"
                              isDisabled={isUpdatingStatus}
                              onPress={() => onFreezeAccount(customer)}
                              className="gap-1.5 font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
                            >
                              <Snowflake className="h-3.5 w-3.5" />
                              <span>{isFrozen ? "Unfreeze" : "Freeze"}</span>
                            </Button>
                          )}
                        </>
                      ) : (
                        <Tooltip delay={150}>
                          <TooltipTrigger className="inline-flex">
                            <Button
                              size="sm"
                              variant="outline"
                              isDisabled={!customer.kycVerified}
                              onPress={() => {
                                if (!customer.kycVerified) return;
                                onQuickCreateAccount?.(customer);
                              }}
                              className="gap-1.5 font-medium"
                            >
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span>Open Account</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="text-xs px-2.5 py-1">
                            {customer.kycVerified
                              ? "Open a new bank account"
                              : "KYC approval required before opening an account"}
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}