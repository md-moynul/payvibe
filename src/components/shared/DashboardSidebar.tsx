"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  Send,
  ArrowLeftRight,
  ArrowDownLeft,
  Landmark,
  Users,
  ShieldCheck,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Shield,
  Briefcase,
  UserCheck,
  FileText,
} from "lucide-react";
import { useAppSelector } from "@/redux/hook";
import { selectCurrentUser, selectUserRole } from "@/redux/features/auth";
import { Tooltip, TooltipTrigger, TooltipContent, Chip } from "@heroui/react";
import PayVibeLogo from "@/components/brand/PayVibeLogo";
import { useDashboardLayout } from "./DashboardLayoutContext";

interface INavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface INavGroup {
  groupTitle: string;
  items: INavItem[];
}

export default function DashboardSidebar() {
  const { isCollapsed, toggleCollapse, isMobileOpen, closeMobileMenu } =
    useDashboardLayout();
  const pathname = usePathname();
  const role = useAppSelector(selectUserRole);
  const user = useAppSelector(selectCurrentUser);

  const navigationGroups: INavGroup[] = React.useMemo(() => {
    if (role === "admin") {
      return [
        {
          groupTitle: "Overview",
          items: [
            {
              label: "Admin Dashboard",
              href: "/dashboard/admin",
              icon: LayoutDashboard,
            },
          ],
        },
        {
          groupTitle: "Finance & Operations",
          items: [
            {
              label: "Bank Accounts",
              href: "/dashboard/admin/accounts",
              icon: Wallet,
            },
            {
              label: "Transactions",
              href: "/dashboard/admin/transactions",
              icon: ArrowLeftRight,
            },
            {
              label: "Deposit/Withdraw Requests",
              href: "/dashboard/admin/requests",
              icon: Clock,
            },
            {
              label: "Loan Management",
              href: "/dashboard/admin/loans",
              icon: Landmark,
            },
            {
              label: "Bank Treasury",
              href: "/dashboard/admin/treasury",
              icon: ShieldCheck,
            },
          ],
        },
        {
          groupTitle: "Management",
          items: [
            {
              label: "Customer Directory",
              href: "/dashboard/admin/customers",
              icon: Users,
            },
            {
              label: "Bank Staff",
              href: "/dashboard/admin/staff",
              icon: ShieldCheck,
            },
            {
              label: "Audit Logs",
              href: "/dashboard/admin/audit-logs",
              icon: FileText,
            },
          ],
        },
      ];
    }

    if (role === "bank-staff") {
      return [
        {
          groupTitle: "Overview",
          items: [
            {
              label: "Staff Dashboard",
              href: "/dashboard/staff",
              icon: LayoutDashboard,
            },
          ],
        },
        {
          groupTitle: "Desk Operations",
          items: [
            {
              label: "Accounts",
              href: "/dashboard/staff/accounts",
              icon: Wallet,
            },
            {
              label: "Customers",
              href: "/dashboard/staff/customers",
              icon: Users,
            },
            {
              label: "Transactions",
              href: "/dashboard/staff/transactions",
              icon: ArrowLeftRight,
            },
            {
              label: "Pending Requests",
              href: "/dashboard/staff/requests",
              icon: Clock,
            },
            {
              label: "Loan Applications",
              href: "/dashboard/staff/loans",
              icon: Landmark,
            },
          ],
        },
      ];
    }

    // Default: Customer Portal
    return [
      {
        groupTitle: "Overview",
        items: [
          {
            label: "Dashboard",
            href: "/dashboard/customer",
            icon: LayoutDashboard,
          },
          {
            label: "My Accounts",
            href: "/dashboard/customer/account",
            icon: Wallet,
          },
        ],
      },
      {
        groupTitle: "Banking & Transfers",
        items: [
          {
            label: "Transfer Funds",
            href: "/dashboard/customer/transfers",
            icon: Send,
          },
          {
            label: "Transaction History",
            href: "/dashboard/customer/transactions",
            icon: ArrowLeftRight,
          },
          {
            label: "Deposit / Withdraw",
            href: "/dashboard/customer/deposits-withdrawals",
            icon: ArrowDownLeft,
          },
        ],
      },
      {
        groupTitle: "Credit & Financing",
        items: [
          {
            label: "Loans & Credit",
            href: "/dashboard/customer/loans",
            icon: Landmark,
          },
        ],
      },
    ];
  }, [role]);

  const isLinkActive = (href: string) => {
    if (
      href === "/dashboard/admin" ||
      href === "/dashboard/staff" ||
      href === "/dashboard/customer"
    ) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const roleLabel =
    role === "admin"
      ? "Admin Console"
      : role === "bank-staff"
        ? "Staff Operations"
        : "Customer Banking";

  const RoleIcon =
    role === "admin" ? Shield : role === "bank-staff" ? Briefcase : UserCheck;

  // Render navigation links list
  const renderNavLinks = (inDrawer: boolean = false) => (
    <div className="space-y-6">
      {navigationGroups.map((group, groupIdx) => (
        <div key={groupIdx} className="space-y-1.5">
          {(!isCollapsed || inDrawer) && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-(--text-muted)">
              {group.groupTitle}
            </p>
          )}

          <div className="space-y-1">
            {group.items.map((item) => {
              const active = isLinkActive(item.href);
              const Icon = item.icon;

              const linkNode = (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (inDrawer) closeMobileMenu();
                  }}
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-150 ${
                    active
                      ? "bg-(--primary) text-white shadow-xs font-semibold"
                      : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary)"
                  } ${isCollapsed && !inDrawer ? "justify-center px-2" : ""}`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      active ? "text-white" : "text-(--text-muted) group-hover:text-(--text-primary)"
                    }`}
                  />
                  {(!isCollapsed || inDrawer) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );

              if (isCollapsed && !inDrawer) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger className="w-full">
                      {linkNode}
                    </TooltipTrigger>
                    <TooltipContent className="text-xs font-medium bg-(--surface) text-(--text-primary) border border-(--border) shadow-md">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return linkNode;
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Out Drawer Navigation */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] flex flex-col border-r border-(--border) bg-(--surface) shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal={isMobileOpen ? true : undefined}
        aria-hidden={!isMobileOpen}
        inert={!isMobileOpen}
        aria-label="Mobile Navigation"
      >
        {/* Drawer Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-(--border)">
          <Link
            href={
              role === "admin"
                ? "/dashboard/admin"
                : role === "bank-staff"
                  ? "/dashboard/staff"
                  : "/dashboard/customer"
            }
            onClick={closeMobileMenu}
            className="flex items-center gap-2"
          >
            <PayVibeLogo width={110} height={28} />
          </Link>
          <button
            type="button"
            onClick={closeMobileMenu}
            className="p-1.5 rounded-lg text-(--text-muted) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-colors cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Role Banner */}
        <div className="px-4 py-3 border-b border-(--border) bg-(--surface-secondary)/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RoleIcon className="h-4 w-4 text-(--primary)" />
            <span className="text-xs font-semibold text-(--text-primary)">
              {roleLabel}
            </span>
          </div>
          <Chip
            size="sm"
            variant="soft"
            className="capitalize text-[10px] font-semibold bg-(--primary-soft) text-(--primary) h-5"
          >
            {role || "Customer"}
          </Chip>
        </div>

        {/* Drawer Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks(true)}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-(--border) bg-(--surface-secondary)/30 space-y-2">
          <div className="flex items-center gap-2 text-xs text-(--text-muted)">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
            <span className="text-[11px] font-medium">All Systems Operational</span>
          </div>
          {user && (
            <p className="text-[11px] text-(--text-secondary) truncate">
              Signed in as <span className="font-medium text-(--text-primary)">{user.name || user.email}</span>
            </p>
          )}
        </div>
      </div>

      {/* Desktop Sticky / Fixed Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 border-r border-(--border) bg-(--surface) transition-all duration-300 z-30 ${
          isCollapsed ? "w-[72px]" : "w-[260px]"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div
          className={`flex h-16 items-center border-b border-(--border) transition-all ${
            isCollapsed
              ? "relative justify-center px-2"
              : "justify-between px-4"
          }`}
        >
          <Link
            href={
              role === "admin"
                ? "/dashboard/admin"
                : role === "bank-staff"
                  ? "/dashboard/staff"
                  : "/dashboard/customer"
            }
            className={`flex items-center ${
              isCollapsed ? "justify-center shrink-0" : "overflow-hidden"
            }`}
            title="PayVibe Dashboard"
          >
            {isCollapsed ? (
              <PayVibeLogo isIconOnly width={34} height={34} />
            ) : (
              <PayVibeLogo width={115} height={28} />
            )}
          </Link>

          {/* Desktop Collapse / Expand Toggle */}
          <button
            type="button"
            onClick={toggleCollapse}
            className={`flex items-center justify-center rounded-lg border border-(--border) text-(--text-muted) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-all cursor-pointer ${
              isCollapsed
                ? "absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-(--surface) shadow-xs z-40 hover:scale-105"
                : "h-7 w-7"
            }`}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar (260px)" : "Collapse sidebar (72px)"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5 text-(--text-primary)" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Portal Scope Pill (Expanded only) */}
        {!isCollapsed && (
          <div className="px-4 py-2.5 border-b border-(--border) bg-(--surface-secondary)/40 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <RoleIcon className="h-3.5 w-3.5 text-(--primary) shrink-0" />
              <span className="text-xs font-semibold text-(--text-primary) truncate">
                {roleLabel}
              </span>
            </div>
            <span className="capitalize text-[10px] font-semibold px-2 py-0.5 rounded-full bg-(--primary-soft) text-(--primary) shrink-0">
              {role || "Customer"}
            </span>
          </div>
        )}

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks(false)}
        </div>

        {/* Desktop Sidebar Footer */}
        <div className="p-3 border-t border-(--border) bg-(--surface-secondary)/20">
          <div
            className={`flex items-center gap-2 rounded-xl bg-(--surface-secondary)/60 p-2.5 text-xs ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
            {!isCollapsed && (
              <span className="text-[11px] font-medium text-(--text-muted) truncate">
                All Systems Operational
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
