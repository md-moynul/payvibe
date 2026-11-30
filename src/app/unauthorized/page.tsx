"use client";

import React, { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, Button, Chip, Spinner } from "@heroui/react";
import {
  ShieldCheck,
  ArrowLeft,
  LayoutDashboard,
  LogIn,
  Home,
  Lock,
  UserCog,
  AlertTriangle,
  Mail,
  Copy,
  Check,
  LifeBuoy,
  FileQuestion,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { useAppDispatch, useAppSelector } from "@/redux/hook";
import {
  selectCurrentUser,
  selectUserRole,
  clearAuth,
} from "@/redux/features/auth";
import { getDashboardHome, normalizeUserRole } from "@/lib/role.helper";

const ALLOWED_DASHBOARD_ROUTES = new Set([
  "/dashboard/admin",
  "/dashboard/staff",
  "/dashboard/customer",
]);

/**
 * Validates that the destination dashboard path is an authentic role route.
 * Falls back safely to /login if the role is guest or invalid.
 */
function getValidatedDashboardDestination(role?: string | null): string {
  const normalized = normalizeUserRole(role);
  if (normalized === "guest") {
    return "/login";
  }
  const home = getDashboardHome(role);
  return ALLOWED_DASHBOARD_ROUTES.has(home) ? home : "/login";
}

/**
 * Generates clear, contextual security explanations based on the attempted
 * route and the user's normalized account role.
 */
function getAccessDeniedReason(role?: string | null, path?: string | null): {
  headline: string;
  explanation: string;
} {
  const normalizedRole = normalizeUserRole(role);

  if (!path) {
    return {
      headline: "Access Authorization Required",
      explanation:
        normalizedRole === "guest"
          ? "You must sign in with a verified PayVibe account to access protected banking features."
          : "Your account credentials do not have clearance to view or perform operations on this protected banking endpoint.",
    };
  }

  if (path.startsWith("/dashboard/admin")) {
    return {
      headline: "Administrative Clearance Required",
      explanation:
        normalizedRole === "customer"
          ? "You are logged in as a Customer. This portal is strictly restricted to Bank Administrators managing institutional accounts, staff directory, and bank liquidity."
          : normalizedRole === "bank-staff"
            ? "This management console requires executive Bank Administrator privileges. Staff desk accounts are not permitted in this area."
            : "This administrative section requires full Bank Administrator clearance. Please sign in with an administrator account.",
    };
  }

  if (path.startsWith("/dashboard/staff")) {
    return {
      headline: "Bank Staff Operations Only",
      explanation:
        normalizedRole === "customer"
          ? "This desk operations portal is reserved for verified Bank Staff officers. Customer accounts are restricted from accessing internal operations and verification queues."
          : "This operations portal is restricted to authorized Bank Staff officers. Your account does not have staff desk privileges.",
    };
  }

  if (path.startsWith("/dashboard/customer")) {
    return {
      headline: "Customer Portal Restriction",
      explanation:
        normalizedRole === "admin"
          ? "You are logged in with an Administrator profile. Customer banking portals are isolated to customer accounts to preserve segregation of duties."
          : "This portal is reserved for retail banking customers to access their personal bank accounts and financial records.",
    };
  }

  if (path.startsWith("/dashboard/loans")) {
    return {
      headline: "Confidential Underwriting Section",
      explanation:
        "Applicant credit risk files, internal appraisal notes, and underwriting metrics are confidential to authorized credit evaluation officers and bank managers.",
    };
  }

  return {
    headline: "Restricted Resource",
    explanation:
      normalizedRole === "guest"
        ? "You are currently not signed in. Access to this banking route requires authentication."
        : `Your current role (${normalizedRole}) does not possess security clearance for ${path} under PayVibe's Role-Based Access Control (RBAC) policy.`,
  };
}

function SecurityIllustration() {
  return (
    <div className="relative flex items-center justify-center">
      {/* Ambient Pulsing Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-24 w-24 rounded-full bg-gradient-to-tr from-rose-500/25 via-amber-500/15 to-transparent blur-xl"
      />

      {/* Layered High-End Security Emblem */}
      <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-red-500/20 bg-gradient-to-b from-red-500/10 via-red-500/5 to-transparent p-3.5 shadow-xl shadow-red-500/5 ring-1 ring-white/30 backdrop-blur-md dark:ring-white/5 sm:h-24 sm:w-24">
        <svg
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-14 w-14 sm:h-16 sm:w-16 drop-shadow-sm"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="shieldGrad" x1="16" y1="12" x2="64" y2="68" gradientUnits="userSpaceOnUse">
              <stop stopColor="#EF4444" />
              <stop offset="0.5" stopColor="#F97316" />
              <stop offset="1" stopColor="#DC2626" />
            </linearGradient>
            <linearGradient id="shieldBg" x1="40" y1="14" x2="40" y2="66" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF2F2" stopOpacity="0.9" />
              <stop offset="1" stopColor="#FEE2E2" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Precision Outer Tech Orbit */}
          <circle
            cx="40"
            cy="40"
            r="37"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle
            cx="40"
            cy="40"
            r="32"
            stroke="#EF4444"
            strokeOpacity="0.2"
            strokeWidth="1.5"
          />

          {/* Central Banking Shield */}
          <path
            d="M40 16C40 16 53 19.5 59 22.5C59 44.5 48.5 57 40 64C31.5 57 21 44.5 21 22.5C27 19.5 40 16 40 16Z"
            fill="url(#shieldBg)"
            stroke="url(#shieldGrad)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Vault Padlock Icon */}
          <rect x="32" y="36" width="16" height="13" rx="3" fill="#EF4444" />
          <path
            d="M35 36V32C35 29.2386 37.2386 27 40 27C42.7614 27 45 29.2386 45 32V36"
            stroke="#EF4444"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="40" cy="42.5" r="1.75" fill="white" />
          <path d="M40 44.25V46" stroke="white" strokeWidth="1.5" strokeLinecap="round" />

          {/* High-tech node beacons */}
          <circle cx="25" cy="27" r="1.5" fill="#F97316" />
          <circle cx="55" cy="27" r="1.5" fill="#EF4444" />
        </svg>
      </div>
    </div>
  );
}

function UnauthorizedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const attemptedPath = searchParams.get("from");
  const user = useAppSelector(selectCurrentUser);
  const rawRole = useAppSelector(selectUserRole);

  const dispatch = useAppDispatch();
  const [isSwitching, setIsSwitching] = useState(false);
  const [navTarget, setNavTarget] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Synchronous lock ref to prevent rapid double-click race conditions
  const actionLockRef = useRef(false);

  // Safe normalized role and user identity handling
  const normalizedRole = normalizeUserRole(rawRole);
  const isGuest = normalizedRole === "guest";
  const validDashboardPath = getValidatedDashboardDestination(rawRole);

  const displayEmail = user?.email?.trim() || (isGuest ? "Not Signed In" : "Authenticated Session");
  const initial = (displayEmail[0] || (isGuest ? "G" : "U")).toUpperCase();
  const reason = getAccessDeniedReason(rawRole, attemptedPath);

  const roleDisplayLabel =
    normalizedRole === "admin"
      ? "Administrator"
      : normalizedRole === "bank-staff"
        ? "Bank Staff"
        : normalizedRole === "customer"
          ? "Customer"
          : "Guest User";

  const roleChipColor: "danger" | "warning" | "accent" | "default" =
    normalizedRole === "admin"
      ? "danger"
      : normalizedRole === "bank-staff"
        ? "warning"
        : normalizedRole === "customer"
          ? "accent"
          : "default";

  const handleCopyPath = async () => {
    if (!attemptedPath) return;
    try {
      await navigator.clipboard.writeText(attemptedPath);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard write failure gracefully
    }
  };

  /**
   * Safe Switch Account handler:
   * 1. Uses synchronous ref lock to prevent duplicate concurrent executions.
   * 2. Purges NextAuth session via signOut.
   * 3. Always clears client-side Redux auth store even if network fails.
   * 4. Redirects cleanly to /login.
   */
  const handleSwitchAccount = async () => {
    if (actionLockRef.current || isSwitching || navTarget) return;
    actionLockRef.current = true;
    setIsSwitching(true);

    try {
      await signOut({ redirect: false });
    } catch (err) {
      console.warn("Sign-out network exception, proceeding with client-side cleanup:", err);
    } finally {
      dispatch(clearAuth());
      router.replace("/login");
    }
  };

  /**
   * Safe navigation with validated destination and double-click lock.
   */
  const handleNavigate = (target: string, path: string) => {
    if (actionLockRef.current || isSwitching || navTarget) return;
    actionLockRef.current = true;
    setNavTarget(target);

    // Validate destination
    const safePath =
      path === "/" || path === "/login" || ALLOWED_DASHBOARD_ROUTES.has(path)
        ? path
        : validDashboardPath;

    router.push(safePath);
  };

  /**
   * Safe Go Back handler:
   * Verifies that the browser has internal history from the same origin before calling router.back().
   * If the user landed here directly (empty history or external link), falls back safely to their dashboard.
   */
  const handleGoBack = () => {
    if (actionLockRef.current || isSwitching || navTarget) return;
    actionLockRef.current = true;
    setNavTarget("back");

    if (typeof window !== "undefined") {
      const hasInternalHistory =
        window.history.length > 1 &&
        document.referrer &&
        document.referrer.startsWith(window.location.origin) &&
        !document.referrer.includes("/unauthorized");

      if (hasInternalHistory) {
        router.back();
        return;
      }
    }

    // Safe fallback destination
    router.push(validDashboardPath);
  };

  const handleContactSupport = () => {
    const subject = encodeURIComponent(
      `Access Request for ${attemptedPath || "Protected Route"}`,
    );
    const body = encodeURIComponent(
      `Hello PayVibe Support Team,\n\nI encountered an Access Restricted (HTTP 403) page and would like to request permission or report an issue.\n\nAccount Email: ${user?.email || "N/A"}\nAssigned Role: ${roleDisplayLabel}\nRequested Endpoint: ${attemptedPath || "N/A"}\n\nThank you.`,
    );
    window.location.href = `mailto:support@payvibe.com?subject=${subject}&body=${body}`;
  };

  const isBusy = isSwitching || navTarget !== null;

  return (
    <main className="relative flex min-h-[calc(100vh-12rem)] items-center justify-center overflow-hidden px-4 py-8 sm:py-12">
      {/* Background radial accent glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/10 blur-3xl"
      />

      <Card className="relative w-full max-w-lg gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card p-0 shadow-2xl md:max-w-4xl lg:max-w-5xl">
        {/* Top accent security gradient line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-orange-400 to-red-500" />

        {/* Two-column layout on desktop, stacked on mobile/tablet */}
        <div className="grid md:grid-cols-[1.15fr_1fr]">
          {/* LEFT: Access Restricted message, security illustration & compliance notice */}
          <section className="flex flex-col items-center justify-between gap-6 p-6 text-center sm:p-10 md:items-start md:text-left lg:p-12">
            <div className="flex flex-col items-center gap-6 md:items-start">
              {/* Illustration and Status Badge Header */}
              <div className="flex flex-col items-center gap-4 sm:flex-row md:items-center">
                <SecurityIllustration />
                <div className="flex flex-col items-center gap-1.5 sm:items-start">
                  <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-600 dark:text-red-400 shadow-xs">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                    </span>
                    HTTP 403 &bull; ACCESS FORBIDDEN
                  </div>
                  <span className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground">
                    PayVibe Security Firewall &bull; Enforced
                  </span>
                </div>
              </div>

              {/* Title & Body Typography */}
              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground">
                  Access Restricted
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400">
                  {reason.headline}
                </p>
                <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                  {reason.explanation}
                </p>
              </div>
            </div>

            {/* Compliance & Security Audit Callout */}
            <div className="flex w-full items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-left text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <span className="font-semibold text-amber-900 dark:text-amber-200">
                  Compliance Notice:
                </span>{" "}
                Cross-role route transitions are strictly audited for institutional transaction safety.
              </div>
            </div>
          </section>

          {/* RIGHT: Session details, role verification & attempted endpoint */}
          <aside className="flex flex-col justify-between gap-6 border-t border-border/70 bg-[#F8FAFC] dark:bg-[#1E293B] p-6 sm:p-10 md:border-l md:border-t-0 lg:p-12">
            <div className="space-y-5">
              {/* Header: Session Status Indicator */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Active Session Audit
                </span>
                {isGuest ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                    Unauthenticated
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Authenticated
                  </div>
                )}
              </div>

              {/* User Identity Card */}
              <div className="flex items-center gap-3.5 rounded-2xl border border-border/60 bg-card p-3.5 shadow-xs">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-sm font-bold text-white shadow-sm ring-2 ring-blue-500/20">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Current Account
                  </p>
                  <p className="truncate text-sm font-bold text-foreground">
                    {displayEmail}
                  </p>
                </div>
              </div>

              {/* Structured Metadata Breakdown */}
              <div className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card text-xs shadow-xs">
                {/* Role Assignment */}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <UserCog className="h-4 w-4 text-primary" />
                    Assigned Role
                  </span>
                  <Chip
                    size="sm"
                    variant="soft"
                    color={roleChipColor}
                    className="h-5 px-2.5 text-[11px] font-bold capitalize"
                  >
                    {roleDisplayLabel}
                  </Chip>
                </div>

                {/* Attempted Endpoint with Copy Option */}
                {attemptedPath ? (
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                      <Lock className="h-4 w-4 text-amber-500" />
                      Requested Path
                    </span>
                    <div className="flex items-center gap-1.5 max-w-[210px]">
                      <code className="min-w-0 truncate rounded-md bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] font-semibold text-foreground border border-border/40 dark:bg-[#1E293B]/50">
                        {attemptedPath}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        aria-label="Copy requested path"
                        onPress={handleCopyPath}
                        className="h-6 w-6 min-w-6 text-muted-foreground hover:text-foreground"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                      <FileQuestion className="h-4 w-4 text-muted-foreground" />
                      Requested Path
                    </span>
                    <span className="text-[11px] text-muted-foreground italic">
                      Direct Navigation
                    </span>
                  </div>
                )}

                {/* Policy Notice */}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    Security Policy
                  </span>
                  <span className="font-semibold text-foreground text-[11px]">
                    Strict RBAC Gate
                  </span>
                </div>
              </div>
            </div>

            {/* Assistance Advisory & Support Action */}
            <div className="space-y-2.5 rounded-xl border border-border/60 bg-card p-3 text-[11px] leading-relaxed text-muted-foreground">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <LifeBuoy className="h-3.5 w-3.5 text-primary" />
                  Need Elevated Permissions?
                </span>
              </div>
              <p>
                If your role requires access to this operational area, submit an access elevation request to your branch administrator.
              </p>
              <Button
                size="sm"
                variant="ghost"
                onPress={handleContactSupport}
                className="w-full justify-center gap-2 border border-blue-200 bg-blue-50 font-semibold text-blue-600 hover:bg-blue-100 dark:border-blue-800/50 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30 h-8 text-xs"
              >
                <Mail className="h-3.5 w-3.5" />
                Contact Bank Support (support@payvibe.com)
              </Button>
            </div>
          </aside>
        </div>

        {/* BOTTOM ACTION DOCK: Four balanced responsive buttons */}
        <div className="border-t border-border/70 bg-card p-5 sm:p-6 lg:px-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
            {/* Primary: Return to Dashboard (or Sign In if Guest) */}
            <Button
              variant="primary"
              fullWidth
              size="md"
              isDisabled={isBusy}
              onPress={() => handleNavigate("dashboard", validDashboardPath)}
              className="h-11 gap-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm shadow-primary/20"
            >
              {navTarget === "dashboard" ? (
                <>
                  <Spinner size="sm" color="current" />
                  <span>{isGuest ? "Opening Sign In..." : "Opening Dashboard..."}</span>
                </>
              ) : isGuest ? (
                <>
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span className="truncate">Sign In to Account</span>
                </>
              ) : (
                <>
                  <LayoutDashboard className="h-4 w-4 shrink-0" />
                  <span className="truncate">My Dashboard</span>
                </>
              )}
            </Button>

            {/* Outlined: Return to Home Page */}
            <Button
              variant="outline"
              fullWidth
              size="md"
              isDisabled={isBusy}
              onPress={() => handleNavigate("home", "/")}
              className="h-11 gap-2 rounded-xl text-xs sm:text-sm font-semibold border-border hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50"
            >
              {navTarget === "home" ? (
                <>
                  <Spinner size="sm" />
                  <span>Loading Home...</span>
                </>
              ) : (
                <>
                  <Home className="h-4 w-4 shrink-0" />
                  <span className="truncate">Home Page</span>
                </>
              )}
            </Button>

            {/* Outlined: Go Back */}
            <Button
              variant="outline"
              fullWidth
              size="md"
              isDisabled={isBusy}
              onPress={handleGoBack}
              className="h-11 gap-2 rounded-xl text-xs sm:text-sm font-semibold border-border hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50"
            >
              {navTarget === "back" ? (
                <>
                  <Spinner size="sm" />
                  <span>Going Back...</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  <span className="truncate">Go Back</span>
                </>
              )}
            </Button>

            {/* Outlined / Action: Switch Account */}
            <Button
              variant="outline"
              fullWidth
              size="md"
              onPress={handleSwitchAccount}
              isDisabled={isBusy}
              className="h-11 gap-2 rounded-xl text-xs sm:text-sm font-semibold border-border hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50"
            >
              {isSwitching ? (
                <>
                  <Spinner size="sm" />
                  <span>Signing out...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span className="truncate">Switch Account</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </main>
  );
}

export default function UnauthorizedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
        </div>
      }
    >
      <UnauthorizedContent />
    </Suspense>
  );
}
