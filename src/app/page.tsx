"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  Chip,
} from "@heroui/react";
import {
  ArrowRight,
  ArrowDownUp,
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Lock,
  ReceiptText,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
  Activity,
} from "lucide-react";

const BANKING_FEATURES = [
  {
    title: "Secure Digital Accounts",
    description:
      "Manage Savings, Current, and Business accounts with configurable daily transfer limits, minimum balance rules, and account status controls.",
    icon: Wallet,
  },
  {
    title: "Instant Fund Transfers",
    description:
      "Send funds between PayVibe accounts with PIN verification, real-time balance updates, and Bangladesh local daily limit protection.",
    icon: ArrowLeftRight,
  },
  {
    title: "Deposit & Withdrawal Requests",
    description:
      "Submit deposit and withdrawal requests directly from your customer dashboard with transparent staff review and status tracking.",
    icon: ArrowDownUp,
  },
  {
    title: "Personal Loan Management",
    description:
      "Apply for Personal, Home, Auto, Education, or Business loans, review repayment schedules, and pay monthly installments online.",
    icon: Landmark,
  },
  {
    title: "Transaction History",
    description:
      "Search and filter your complete transaction ledger by type, status, and date range with downloadable transaction receipts.",
    icon: ReceiptText,
  },
  {
    title: "Financial Overview",
    description:
      "Monitor your total balance, active accounts, recent activity, and loan repayment progress from one unified dashboard.",
    icon: LayoutDashboard,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Complete KYC verification and open a Savings, Current, or Business account tailored to your financial goals.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Manage Your Money",
    description:
      "Transfer funds with PIN confirmation, submit deposit or withdrawal requests, and manage loan applications.",
    icon: Send,
  },
  {
    step: "03",
    title: "Track Your Financial Activity",
    description:
      "Review real-time account balances, monthly repayment windows, and a complete audit trail of completed transactions.",
    icon: BarChart3,
  },
];

const SECURITY_CAPABILITIES = [
  {
    title: "Secure Authentication",
    description:
      "Credential-based sign-in with hashed passwords and dedicated transaction PIN verification for outgoing fund transfers.",
    icon: KeyRound,
  },
  {
    title: "Role-Based Access Control",
    description:
      "Strict separation across Customer, Bank Staff, and Admin portals enforced at both routing middleware and API endpoints.",
    icon: ShieldCheck,
  },
  {
    title: "Protected Financial Workflows",
    description:
      "Atomic multi-document database transactions and balance checks prevent double-spending and duplicate loan repayments.",
    icon: Lock,
  },
  {
    title: "Transaction Monitoring",
    description:
      "Staff and Admin oversight with transaction flagging, KYC verification gates, and configurable daily transfer limits.",
    icon: Activity,
  },
];

export default function Home() {
  const router = useRouter();

  const handleExploreFeatures = () => {
    const el = document.getElementById("features");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <main className="flex flex-col min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-24 lg:pb-32">
        {/* Soft brand purple ambient accents matching Login page */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[var(--brand-primary)]/5 via-transparent to-[var(--brand-primary-light)]/10 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -top-24 left-1/4 w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full bg-[var(--brand-primary)]/10 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-0 right-1/6 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[var(--brand-primary-light)]/10 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center justify-center lg:justify-start">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-semibold uppercase tracking-wider border border-[var(--brand-primary-light)]/30">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  SMART BANKING, SIMPLIFIED
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                Your Money.{" "}
                <span className="text-[var(--primary)]">Your Control.</span>{" "}
                <br className="hidden sm:inline" />
                Your Future.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Experience smarter digital banking with secure transactions,
                flexible accounts, and convenient financial management.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  onPress={() => router.push("/login")}
                  className="w-full sm:w-auto h-12 px-7 rounded-xl font-semibold text-base bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <span className="flex items-center justify-center gap-2">
                    Get Started
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onPress={handleExploreFeatures}
                  className="w-full sm:w-auto h-12 px-7 rounded-xl font-semibold text-base border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--brand-primary-light)] hover:bg-[var(--surface-secondary)] transition-all cursor-pointer"
                >
                  Explore Features
                </Button>
              </div>

              {/* Capability Summary Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[var(--border)] max-w-lg mx-auto lg:mx-0">
                <div>
                  <p className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    3 Account Tiers
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Savings, Current &amp; Business
                  </p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    PIN Protected
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Verified fund transfers
                  </p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    Full Audit Log
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Real-time ledger records
                  </p>
                </div>
              </div>
            </div>

            {/* Right Side: Premium Fintech Banking Preview */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-lg">
                {/* Main Banking Dashboard Preview Card */}
                <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7 shadow-xl space-y-5">
                  {/* Top Bar */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                        <CreditCard className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[var(--text-muted)]">
                          Primary Digital Account
                        </p>
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          Savings Account • PV-•••• 8821
                        </p>
                      </div>
                    </div>
                    <Chip
                      size="sm"
                      variant="soft"
                      className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs px-2.5"
                    >
                      Active
                    </Chip>
                  </div>

                  {/* Brand Purple Account Card */}
                  <div className="rounded-2xl p-6 bg-gradient-to-br from-[#635BFF] via-[#554DF0] to-[#4F46E5] text-white shadow-lg relative overflow-hidden">
                    <div
                      className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-white/10 blur-xl pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="relative z-10 space-y-5">
                      <div className="flex items-center justify-between text-xs font-medium text-white/80">
                        <span className="uppercase tracking-wider">
                          Available Balance
                        </span>
                        <span>BDT</span>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold tracking-tight">
                        ৳48,500.00
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs text-white/85">
                        <span>Daily Limit: ৳50,000</span>
                        <span className="font-semibold">PIN Enabled</span>
                      </div>
                    </div>
                  </div>

                  {/* Recent Ledger Activity Preview */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Recent Activity
                      </span>
                      <span className="text-[var(--text-muted)]">
                        Live Ledger
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            Fund Transfer
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Completed • PIN Verified
                          </p>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] shrink-0">
                        ৳5,000.00
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            Deposit Approved
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Completed • Balance Updated
                          </p>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        +৳12,000.00
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BANKING FEATURES SECTION */}
      <section
        id="features"
        className="py-16 sm:py-24 bg-[var(--surface)] border-y border-[var(--border)] scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-semibold uppercase tracking-wider">
              Banking Features
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Everything You Need in One Portal
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Built for everyday digital banking, transparent approvals, and
              accurate financial record-keeping.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BANKING_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-app)]/60 hover:bg-[var(--surface)] hover:border-[var(--brand-primary-light)] hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
                >
                  <CardHeader className="p-0 pb-4 flex items-center justify-start">
                    <div className="h-11 w-11 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </CardHeader>
                  <CardTitle className="text-lg font-semibold text-[var(--text-primary)]">
                    {feature.title}
                  </CardTitle>
                  <CardDescription className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-16 sm:py-24 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-semibold uppercase tracking-wider">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Simple Steps to Smarter Banking
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Get started quickly and manage your accounts, transfers, and loans
              with confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-xs hover:border-[var(--brand-primary-light)] hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="text-2xl font-bold text-[var(--primary)]/30 font-mono">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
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
        className="py-16 sm:py-24 bg-[var(--surface)] border-y border-[var(--border)] scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              Security &amp; Trust
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Built Around Accountable Financial Controls
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Every action in PayVibe is gated by role-based permissions,
              server-side validation, and atomic ledger recording.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {SECURITY_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 p-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-app)]/60 hover:bg-[var(--surface)] hover:border-[var(--brand-primary-light)] transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FINAL CALL-TO-ACTION SECTION */}
      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#635BFF] via-[#564EEB] to-[#4F46E5] p-8 sm:p-12 lg:p-16 text-white shadow-xl">
            <div
              className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left">
              <div className="space-y-3 max-w-xl">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                  Ready to Take Control of Your Money?
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  Start managing your financial activities with PayVibe.
                </p>
              </div>

              <Button
                size="lg"
                onPress={() => router.push("/login")}
                className="h-12 px-8 rounded-xl bg-white text-[#4F46E5] hover:bg-white/95 font-semibold text-base shadow-lg hover:shadow-xl transition-all shrink-0 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  Create Your Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
