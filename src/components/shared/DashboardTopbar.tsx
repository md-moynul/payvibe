"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  ChevronDown,
  LogOut,
  Shield,
  Briefcase,
  UserCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Avatar, AvatarFallback, Chip } from "@heroui/react";
import { useAppDispatch, useAppSelector } from "@/redux/hook";
import {
  clearAuth,
  selectCurrentUser,
  selectUserRole,
} from "@/redux/features/auth";
import { signOut } from "next-auth/react";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { useDashboardLayout } from "./DashboardLayoutContext";

// Map routes to human-friendly breadcrumbs & titles
const ROUTE_TITLES: Record<string, { title: string; section: string }> = {
  "/dashboard/admin": { title: "Admin Overview", section: "Governance" },
  "/dashboard/admin/accounts": { title: "Bank Accounts", section: "Finance" },
  "/dashboard/admin/customers": { title: "Customer Directory", section: "Management" },
  "/dashboard/admin/staff": { title: "Bank Staff", section: "Management" },
  "/dashboard/admin/transactions": { title: "Transactions Ledger", section: "Audit" },
  "/dashboard/admin/audit-logs": { title: "Governance Audit Logs", section: "Compliance" },
  "/dashboard/admin/requests": { title: "Service Requests", section: "Operations" },
  "/dashboard/admin/loans": { title: "Loan Management", section: "Credit" },
  "/dashboard/admin/treasury": {
    title: "Bank Treasury",
    section: "Finance & Operations",
  },

  "/dashboard/staff": { title: "Staff Operations", section: "Desk" },
  "/dashboard/staff/accounts": { title: "Customer Accounts", section: "Desk" },
  "/dashboard/staff/customers": { title: "Customer Verification", section: "Compliance" },
  "/dashboard/staff/transactions": { title: "Transaction Audits", section: "Desk" },
  "/dashboard/staff/requests": { title: "Pending Requests", section: "Operations" },
  "/dashboard/staff/loans": { title: "Loan Review Queue", section: "Credit" },

  "/dashboard/customer": { title: "Personal Banking", section: "Overview" },
  "/dashboard/customer/account": { title: "Account Summary", section: "Accounts" },
  "/dashboard/customer/transfers": { title: "Transfer Funds", section: "Payments" },
  "/dashboard/customer/transactions": { title: "Transaction History", section: "Ledger" },
  "/dashboard/customer/deposits-withdrawals": { title: "Deposit & Withdraw", section: "Banking" },
  "/dashboard/customer/deposits-withdrawals/deposits": { title: "Deposit Funds", section: "Banking" },
  "/dashboard/customer/deposits-withdrawals/withdrawals": { title: "Withdraw Funds", section: "Banking" },
  "/dashboard/customer/loans": { title: "Personal Loans", section: "Financing" },
};

export default function DashboardTopbar() {
  const { toggleMobileMenu } = useDashboardLayout();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const role = useAppSelector(selectUserRole);

  // Close dropdown on route change via render-time state adjustment (React 19 pattern)
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setIsProfileOpen(false);
    setShowNotifications(false);
  }

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Determine current page title and section
  const currentRouteMeta = React.useMemo(() => {
    if (ROUTE_TITLES[pathname]) {
      return ROUTE_TITLES[pathname];
    }
    // Dynamic matching for accounts/[id]
    if (pathname.includes("/accounts/")) {
      return { title: "Account Details", section: "Accounts" };
    }
    if (pathname.includes("/loans/")) {
      return { title: "Loan Details", section: "Credit" };
    }
    return { title: "Dashboard", section: "Portal" };
  }, [pathname]);

  const handleSignOut = async () => {
    setIsProfileOpen(false);
    await signOut({ redirect: false });
    dispatch(clearAuth());
    router.push("/login");
    router.refresh();
  };

  const roleLabel =
    role === "admin"
      ? "Admin"
      : role === "bank-staff"
        ? "Staff"
        : "Customer";

  const RoleIcon =
    role === "admin" ? Shield : role === "bank-staff" ? Briefcase : UserCheck;

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-(--border) bg-(--surface)/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md transition-colors">
      {/* Left Area: Mobile Drawer Toggle & Dynamic Breadcrumbs */}
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Trigger */}
        <button
          type="button"
          onClick={toggleMobileMenu}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--border) text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-colors lg:hidden cursor-pointer"
          aria-label="Open sidebar menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Dynamic Breadcrumbs & Section Title */}
        <div className="flex flex-col">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-(--text-muted)">
            <Link
              href={
                role === "admin"
                  ? "/dashboard/admin"
                  : role === "bank-staff"
                    ? "/dashboard/staff"
                    : "/dashboard/customer"
              }
              className="hover:text-(--primary) transition-colors"
            >
              Dashboard
            </Link>
            <ChevronRight className="h-3 w-3 text-(--text-muted)/60" />
            <span>{currentRouteMeta.section}</span>
          </div>
          <h1 className="text-sm sm:text-base font-bold text-(--text-primary) leading-tight tracking-tight">
            {currentRouteMeta.title}
          </h1>
        </div>
      </div>

      {/* Right Area: Theme Toggle, Notifications, User Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme Switcher Button */}
        <ThemeToggle size="sm" />

        {/* Notification Bell Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-(--border) bg-(--surface) text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:border-(--primary)/40"
            aria-label="View notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-(--primary) ring-2 ring-[var(--surface)]" />
          </button>

          {/* Notifications Dropdown Card */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-(--border) bg-(--surface) p-4 shadow-xl z-50">
              <div className="flex items-center justify-between pb-3 border-b border-(--border)">
                <span className="text-xs font-bold text-(--text-primary)">Notifications</span>
                <span className="text-[10px] text-(--primary) font-semibold cursor-pointer hover:underline">
                  Mark all as read
                </span>
              </div>
              <div className="py-6 text-center">
                <p className="text-xs text-(--text-muted)">No new unread alerts</p>
                <p className="text-[11px] text-(--text-muted)/80 mt-1">
                  You are fully up to date with your account activities.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-xl border border-(--border) bg-(--surface) p-1 sm:px-2.5 sm:py-1 text-left shadow-xs hover:bg-(--surface-secondary) transition-all cursor-pointer focus:outline-none focus:ring-2 focus:border-(--primary)/40"
            aria-expanded={isProfileOpen}
            aria-haspopup="true"
            aria-label="User profile menu"
          >
            <Avatar size="sm" variant="soft" className="h-7 w-7 text-xs bg-(--primary-soft) text-(--primary) font-bold">
              <AvatarFallback>
                {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-(--text-primary) leading-tight max-w-28 truncate">
                {user?.name || user?.email?.split("@")[0] || "User"}
              </span>
              <span className="text-[10px] text-(--text-muted) leading-tight capitalize">
                {roleLabel}
              </span>
            </div>

            <ChevronDown
              className={`h-3.5 w-3.5 text-(--text-muted) transition-transform duration-200 hidden sm:block ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* User Profile Dropdown Menu */}
          {isProfileOpen && (
            <div
              className="absolute right-0 mt-2 w-64 rounded-xl border border-(--border) bg-(--surface) p-2 shadow-2xl z-50 transition-all duration-150"
              role="menu"
              aria-orientation="vertical"
            >
              {/* Profile Details Header */}
              <div className="px-3 py-2.5 border-b border-(--border) mb-1">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-bold text-(--text-primary) truncate">
                    {user?.name || "PayVibe Account"}
                  </p>
                  <Chip
                    size="sm"
                    variant="soft"
                    className="capitalize text-[10px] font-semibold bg-(--primary-soft) text-(--primary) h-4 px-1.5"
                  >
                    {roleLabel}
                  </Chip>
                </div>
                <p className="text-[11px] text-(--text-muted) truncate">
                  {user?.email || "user@payvibe.com"}
                </p>
              </div>

              {/* Navigation Options */}
              <div className="space-y-0.5">
                <Link
                  href="/"
                  target="_blank"
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-colors"
                  role="menuitem"
                >
                  <span className="flex items-center gap-2">
                    <ExternalLink className="h-3.5 w-3.5 text-(--text-muted)" />
                    PayVibe Public Home
                  </span>
                </Link>

                <div className="px-3 py-1.5 flex items-center justify-between text-xs text-(--text-secondary)">
                  <span className="flex items-center gap-2">
                    <RoleIcon className="h-3.5 w-3.5 text-(--primary)" />
                    Active Role
                  </span>
                  <span className="font-semibold text-(--text-primary) capitalize text-[11px]">
                    {role || "Customer"}
                  </span>
                </div>
              </div>

              {/* Divider & Sign Out Action */}
              <div className="border-t border-(--border) mt-1.5 pt-1">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-(--error) hover:bg-(--surface-secondary) transition-colors cursor-pointer text-left"
                  role="menuitem"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
