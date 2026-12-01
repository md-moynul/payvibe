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
import { getDashboardHome, normalizeUserRole } from "@/lib/role.helper";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#security", label: "Security" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const role = useAppSelector(selectUserRole);
  const router = useRouter();
  const pathname = usePathname();

  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  const normalizedRole = normalizeUserRole(role);
  const dashboardHref = getDashboardHome(role);

  const handleSignOut = async () => {
    setIsMenuOpen(false);
    await signOut({ redirect: false });
    dispatch(clearAuth());
    router.push("/login");
    router.refresh();
  };

  const roleLabel =
    normalizedRole === "admin"
      ? "Admin"
      : normalizedRole === "bank-staff"
        ? "Staff"
        : "Customer";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-(--border)/80 bg-(--surface)/85 backdrop-blur-xl transition-colors">
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
        aria-label="Main Navigation"
      >
        {/* Left: Mobile Toggle + Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            className="lg:hidden p-2 -ml-1 rounded-xl text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--surface-secondary) transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            {isMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF] rounded-lg"
          >
            <PayVibeLogo width={36} height={36} priority />
          </Link>
        </div>

        {/* Center: Clean Editorial Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const isActive = item.href === "/" && pathname === "/";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "font-semibold text-[#635BFF] dark:text-[#8B83FF]"
                    : "font-medium text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--surface-secondary)/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {isAuthenticated && (
            <Link
              href={dashboardHref}
              className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-[#635BFF] dark:text-[#8B83FF] bg-[#635BFF]/10 hover:bg-[#635BFF] hover:text-white transition-all"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          )}
        </div>

        {/* Right: Theme Toggle + Auth Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle size="sm" />

          {isAuthenticated && user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-(--border) bg-(--surface-secondary)/70 px-2.5 py-1">
                <Avatar
                  size="sm"
                  variant="soft"
                  className="h-6 w-6 text-[11px] font-bold bg-[#635BFF]/15 text-[#635BFF] dark:text-[#8B83FF]"
                >
                  <AvatarFallback>
                    {(user.name || user.email || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-semibold text-(--text-primary) max-w-28 truncate">
                  {user.name || user.email?.split("@")[0]}
                </span>
                <Chip
                  size="sm"
                  variant="soft"
                  className="capitalize text-[10px] font-semibold bg-[#635BFF]/12 text-[#635BFF] dark:text-[#8B83FF] h-5 px-2"
                >
                  {roleLabel}
                </Chip>
              </div>

              <Button
                size="sm"
                variant="outline"
                onPress={handleSignOut}
                className="h-9.5 px-3.5 rounded-xl border-(--border) text-(--text-primary) hover:bg-(--surface-secondary) font-semibold text-xs sm:text-sm cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </span>
              </Button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center justify-center h-9.5 px-4 rounded-xl text-sm font-semibold text-(--text-primary) hover:bg-(--surface-secondary) transition-colors"
              >
                Sign In
              </Link>
              <Button
                size="sm"
                variant="primary"
                onPress={() => router.push("/login")}
                className="h-9.5 px-4 sm:px-5 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold text-xs sm:text-sm shadow-xs hover:shadow-sm transition-all cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-white">
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Button>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {isMenuOpen && (
        <div className="lg:hidden border-t border-(--border) bg-(--surface) px-4 py-4 space-y-3 shadow-lg">
          {isAuthenticated && user && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-(--border) bg-(--surface-secondary)/60">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  size="sm"
                  variant="soft"
                  className="h-9 w-9 text-sm font-bold bg-[#635BFF]/15 text-[#635BFF] dark:text-[#8B83FF]"
                >
                  <AvatarFallback>
                    {(user.name || user.email || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-(--text-primary) truncate">
                    {user.name || user.email?.split("@")[0]}
                  </p>
                  <p className="text-xs text-(--text-muted) truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              <Chip
                size="sm"
                variant="soft"
                className="capitalize text-[11px] font-semibold bg-[#635BFF]/12 text-[#635BFF] dark:text-[#8B83FF] h-5 px-2 shrink-0"
              >
                {roleLabel}
              </Chip>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-2.5 px-3 rounded-xl text-sm font-medium text-(--text-primary) hover:bg-(--surface-secondary) transition-colors"
              >
                {item.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <Link
                href={dashboardHref}
                onClick={() => setIsMenuOpen(false)}
                className="mt-1 w-full py-2.5 px-3 rounded-xl text-sm font-semibold text-[#635BFF] dark:text-[#8B83FF] bg-[#635BFF]/10 flex items-center justify-between"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-(--border)">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-center h-10 rounded-xl border border-(--border) text-sm font-semibold text-(--text-primary) hover:bg-(--surface-secondary)"
                >
                  Sign In
                </Link>
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-center h-10 rounded-xl bg-[#635BFF] text-sm font-semibold text-white hover:bg-[#4F46E5]"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
