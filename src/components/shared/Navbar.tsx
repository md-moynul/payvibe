"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, AvatarFallback, Button, Chip } from "@heroui/react";
import { Menu, X, ArrowRight, LogOut, LayoutDashboard } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hook";
import {
  clearAuth,
  selectCurrentUser,
  selectIsAuthenticated,
  selectUserRole,
} from "@/redux/features/auth";
import { signOut } from "next-auth/react";
import PayVibeLogo from "@/components/brand/PayVibeLogo";
import ThemeToggle from "@/components/theme/ThemeToggle";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const role = useAppSelector(selectUserRole);
  const router = useRouter();
  const pathname = usePathname();

  // If inside the dashboard shell, the dedicated DashboardTopbar manages navigation
  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  const dashboardHref =
    role === "admin"
      ? "/dashboard/admin"
      : role === "bank-staff"
        ? "/dashboard/staff"
        : "/dashboard/customer";

  const handleAuthAction = async () => {
    if (isAuthenticated) {
      await signOut({ redirect: false });
      dispatch(clearAuth());
      router.push("/login");
      router.refresh();
    } else {
      router.push("/login");
    }
  };

  const roleLabel =
    role === "admin"
      ? "Admin"
      : role === "bank-staff"
        ? "Staff"
        : "Customer";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md transition-colors">
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
        aria-label="Main Navigation"
      >
        {/* Left: Mobile Toggle + PayVibe Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/" className="flex items-center gap-2">
            <PayVibeLogo width={120} height={30} />
          </Link>
        </div>

        {/* Center: Public Links / Dashboard Shortcuts */}
        <div className="hidden lg:flex items-center gap-2">
          <Link
            href="/"
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              pathname === "/"
                ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
            }`}
          >
            Home
          </Link>

          {isAuthenticated && (
            <Link
              href={dashboardHref}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--primary)] bg-[var(--primary-soft)] hover:bg-[var(--primary)] hover:text-white transition-all shadow-xs"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Go to Dashboard
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        {/* Right: Theme Toggle, User Profile, Auth Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle size="sm" />

          {isAuthenticated && user && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 py-1 shadow-2xs">
              <Avatar
                size="sm"
                variant="soft"
                className="h-6 w-6 text-[10px] font-bold bg-[var(--primary-soft)] text-[var(--primary)]"
              >
                <AvatarFallback>
                  {(user.name || user.email || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <span className="text-xs font-semibold text-[var(--text-primary)] max-w-28 truncate">
                {user.name || user.email?.split("@")[0]}
              </span>

              <Chip
                size="sm"
                variant="soft"
                className="capitalize text-[10px] font-semibold bg-[var(--primary-soft)] text-[var(--primary)] h-4 px-1.5"
              >
                {roleLabel}
              </Chip>
            </div>
          )}

          <Button
            size="sm"
            variant={isAuthenticated ? "outline" : "primary"}
            onPress={handleAuthAction}
            className={`font-semibold rounded-lg px-4 text-xs h-9 cursor-pointer transition-all ${
              isAuthenticated
                ? "border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                : "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-xs"
            }`}
          >
            {isAuthenticated ? (
              <span className="flex items-center gap-1.5">
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </span>
            ) : (
              "Sign In"
            )}
          </Button>
        </div>
      </nav>

      {/* Mobile Drawer Menu on Public Pages */}
      {isMenuOpen && (
        <div className="lg:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 flex flex-col gap-3">
          {isAuthenticated && user && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]">
              <div className="flex items-center gap-3">
                <Avatar
                  size="sm"
                  variant="soft"
                  className="h-8 w-8 text-xs font-bold bg-[var(--primary-soft)] text-[var(--primary)]"
                >
                  <AvatarFallback>
                    {(user.name || user.email || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {user.name || user.email?.split("@")[0]}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] truncate max-w-44">
                    {user.email}
                  </span>
                </div>
              </div>
              <Chip
                size="sm"
                variant="soft"
                className="capitalize text-[10px] font-semibold bg-[var(--primary-soft)] text-[var(--primary)] h-4 px-1.5"
              >
                {roleLabel}
              </Chip>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setIsMenuOpen(false)}
              className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors"
            >
              Home
            </Link>

            {isAuthenticated && (
              <Link
                href={dashboardHref}
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-[var(--primary)] bg-[var(--primary-soft)] hover:bg-[var(--primary)] hover:text-white transition-all flex items-center justify-between"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
