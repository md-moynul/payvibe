"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  Activity,
  ArrowDownUp,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Lock,
  ReceiptText,
  Send,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { useAppSelector } from "@/redux/hook";
import {
  selectIsAuthenticated,
  selectUserRole,
} from "@/redux/features/auth";
import { getDashboardHome, normalizeUserRole } from "@/lib/role.helper";
import HeroDashboardPreview from "@/components/home/HeroDashboardPreview";

const BANKING_FEATURES = [
  {
    title: "Digital Bank Accounts",
    description:
      "Open and manage Savings, Current, and Business accounts with configurable daily transfer limits, minimum balance rules, and account status controls.",
    icon: Wallet,
  },
  {
    title: "PIN-Verified Transfers",
    description:
      "Transfer funds between PayVibe accounts with dedicated transaction PIN verification, atomic balance updates, and daily limit enforcement.",
    icon: ArrowLeftRight,
  },
  {
    title: "Deposit & Withdrawal Requests",
    description:
      "Submit deposit and cash withdrawal requests directly from your portal with transparent Staff review and atomic settlement.",
    icon: ArrowDownUp,
  },
  {
    title: "Loan & EMI Management",
    description:
      "Apply for Personal, Home, Auto, Education, or Business loans, review installment schedules, and make repayments online.",
    icon: Landmark,
  },
  {
    title: "Immutable Transaction Ledger",
    description:
      "Search and filter your transaction history by type, status, and date range with printable digital receipts.",
    icon: ReceiptText,
  },
  {
    title: "Role-Based Financial Overview",
    description:
      "Dedicated portals for Customers, Bank Staff, and Administrators with real-time balances, loan progress, and compliance controls.",
    icon: LayoutDashboard,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Register & Verify KYC",
    description:
      "Create your customer profile, complete KYC verification, and open a Savings, Current, or Business bank account.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Transact with PIN Security",
    description:
      "Send transfers with PIN confirmation, submit deposit or withdrawal requests, and apply for loans from your dashboard.",
    icon: Send,
  },
  {
    step: "03",
    title: "Track Every Ledger Entry",
    description:
      "Monitor real-time balances, monthly loan repayment schedules, and an immutable audit trail of completed activity.",
    icon: BarChart3,
  },
];

const SECURITY_CAPABILITIES = [
  {
    title: "Hashed Credentials & PIN Verification",
    description:
      "Bcrypt-hashed passwords for session authentication paired with dedicated transaction PIN verification on outgoing fund transfers.",
    icon: KeyRound,
  },
  {
    title: "Strict Role-Based Access Control",
    description:
      "Server-enforced separation across Customer, Bank Staff, and Admin portals at both middleware and API route levels.",
    icon: ShieldCheck,
  },
  {
    title: "Atomic ACID Financial Workflows",
    description:
      "Multi-document MongoDB transactions and conditional balance checks prevent duplicate disbursements, double-spending, and race conditions.",
    icon: Lock,
  },
  {
    title: "Governance & Audit Monitoring",
    description:
      "Admin oversight with KYC verification gates, transaction flagging, configurable transfer limits, and append-only governance audit logs.",
    icon: Activity,
  },
];

export default function Home() {
  const router = useRouter();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const rawRole = useAppSelector(selectUserRole);
  const normalizedRole = normalizeUserRole(rawRole);
  const dashboardHref = getDashboardHome(rawRole);

  const primaryCtaLabel = isAuthenticated
    ? normalizedRole === "admin"
      ? "Open Admin Console"
      : normalizedRole === "bank-staff"
        ? "Open Staff Portal"
        : "Open My Dashboard"
    : "Get Started";

  const handlePrimaryCta = () => {
    router.push(isAuthenticated ? dashboardHref : "/login");
  };

  const handleExploreFeatures = () => {
    const el = document.getElementById("features");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <main className="flex flex-col min-h-screen bg-(--bg-app) text-(--text-primary) overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28 border-b border-(--border)/60">
        {/* Subtle Architectural Grid & Ambient Wash */}
        <div
          className="absolute inset-0 bg-[radial-gradient(#635BFF14_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_55%,transparent_100%)] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 top-0 h-96 bg-linear-to-b from-[#635BFF]/6 via-transparent to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center justify-center lg:justify-start">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-(--surface) border border-(--border) text-xs font-semibold text-[#635BFF] dark:text-[#8B83FF] shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#635BFF] dark:bg-[#8B83FF]" />
                  PayVibe Digital Banking
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-(--text-primary) leading-[1.1]">
                Modern banking built for{" "}
                <span className="text-[#635BFF] dark:text-[#8B83FF]">
                  control
                </span>{" "}
                and clarity.
              </h1>

              <p className="text-base sm:text-lg text-(--text-secondary) max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Manage KYC-verified accounts, PIN-protected transfers, deposit
                and withdrawal approvals, and loan repayment schedules from one
                unified financial platform.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  onPress={handlePrimaryCta}
                  className="w-full sm:w-auto h-11.5 px-7 rounded-xl font-semibold text-sm sm:text-base bg-[#635BFF] hover:bg-[#4F46E5] !text-white shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  <span className="flex items-center justify-center gap-2 text-white">
                    {primaryCtaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onPress={handleExploreFeatures}
                  className="w-full sm:w-auto h-11.5 px-7 rounded-xl font-semibold text-sm sm:text-base border border-(--border) bg-(--surface) text-(--text-primary) hover:border-[#635BFF]/40 hover:bg-(--surface-secondary) transition-all cursor-pointer"
                >
                  Explore Features
                </Button>
              </div>

              {/* Capability Summary Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-(--border) max-w-lg mx-auto lg:mx-0">
                <div>
                  <p className="text-sm font-bold text-(--text-primary)">
                    3 Account Tiers
                  </p>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    Savings, Current &amp; Business
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-(--text-primary)">
                    PIN Protected
                  </p>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    Verified fund transfers
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-(--text-primary)">
                    Audit Ledger
                  </p>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    Atomic ledger records
                  </p>
                </div>
              </div>
            </div>

            {/* Right Content: Interactive Portal Preview */}
            <div className="lg:col-span-6">
              <HeroDashboardPreview />
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURES SECTION */}
      <section
        id="features"
        className="py-16 sm:py-24 bg-(--surface) scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#635BFF] dark:text-[#8B83FF]">
              Platform Capabilities
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-(--text-primary)">
              Everything you need for everyday banking and governance.
            </h2>
            <p className="text-sm sm:text-base text-(--text-secondary) leading-relaxed">
              Purpose-built workflows for customers, bank staff, and
              administrators with consistent server-side enforcement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {BANKING_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-(--border) bg-(--bg-app)/60 hover:bg-(--surface) p-6 hover:border-[#635BFF]/40 hover:shadow-lg transition-all duration-200"
                >
                  <div className="h-11 w-11 rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center mb-5 group-hover:bg-[#635BFF] group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-(--text-primary)">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-(--text-secondary) mt-2 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION */}
      <section
        id="how-it-works"
        className="py-16 sm:py-24 border-t border-(--border) scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#635BFF] dark:text-[#8B83FF]">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-(--text-primary)">
              Three clear steps from onboarding to ledger settlement.
            </h2>
            <p className="text-sm sm:text-base text-(--text-secondary)">
              Get started quickly and manage your accounts, transfers, and loans
              with confidence.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Subtle connecting line on desktop */}
            <div
              className="hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-(--border)"
              aria-hidden="true"
            />

            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-(--border) bg-(--surface) p-6 sm:p-7 shadow-2xs hover:border-[#635BFF]/40 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="relative z-10 h-11 w-11 rounded-xl bg-[#635BFF] text-white flex items-center justify-center shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-full bg-(--surface-secondary) text-(--text-muted) border border-(--border)">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-(--text-primary)">
                    {item.title}
                  </h3>
                  <p className="text-sm text-(--text-secondary) mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SECURITY & TRUST SECTION */}
      <section
        id="security"
        className="py-16 sm:py-24 bg-(--surface) border-y border-(--border) scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Security Summary */}
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Security &amp; Governance
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-(--text-primary)">
                Built around accountable financial controls.
              </h2>
              <p className="text-sm sm:text-base text-(--text-secondary) leading-relaxed">
                Every operation in PayVibe is protected by server-side
                authorization, conditional balance checks, and append-only audit
                logging.
              </p>

              <div className="rounded-2xl border border-(--border) bg-(--bg-app)/80 p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                  Core Safeguards
                </p>
                {[
                  "Middleware + API route role verification",
                  "Transaction PIN verification on transfers",
                  "Append-only Admin governance audit trail",
                ].map((point) => (
                  <div
                    key={point}
                    className="flex items-center gap-2.5 text-sm text-(--text-primary)"
                  >
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 2x2 Security Cards */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {SECURITY_CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 rounded-2xl border border-(--border) bg-(--bg-app)/60 hover:bg-(--surface) hover:border-[#635BFF]/40 transition-all space-y-3"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-(--text-primary)">
                      {item.title}
                    </h3>
                    <p className="text-sm text-(--text-secondary) leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. FINAL CTA SECTION */}
      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden bg-linear-to-br from-[#635BFF] via-[#564EEB] to-[#4338CA] p-8 sm:p-12 lg:p-14 text-white shadow-xl">
            <div
              className="absolute inset-0 bg-[radial-gradient(#ffffff1a_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left">
              <div className="space-y-3 max-w-xl">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                  Ready to take control of your banking?
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  {isAuthenticated
                    ? "Return to your PayVibe portal to manage accounts, transfers, deposits, and loans."
                    : "Sign in or register your PayVibe customer account to get started in seconds."}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
                <Button
                  size="lg"
                  onPress={handlePrimaryCta}
                  className="w-full sm:w-auto h-11.5 px-7 rounded-xl bg-white text-[#4F46E5] hover:bg-white/95 font-semibold text-sm sm:text-base shadow-lg transition-all cursor-pointer"
                >
                  <span className="flex items-center justify-center gap-2">
                    {isAuthenticated ? primaryCtaLabel : "Create Account"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Button>

                {!isAuthenticated && (
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center h-11.5 px-6 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base transition-all"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
