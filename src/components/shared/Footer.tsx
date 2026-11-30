"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PayVibeLogo from "@/components/brand/PayVibeLogo";

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  // If inside the dashboard, the dedicated dashboard layout owns the view
  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  return (
    <footer className="w-full border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <PayVibeLogo width={120} height={30} />
            </Link>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
              Empowering individuals and modern businesses with seamless money transfers,
              smart multi-account control, and bank-grade encryption.
            </p>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>All Systems Operational • 99.99% Uptime</span>
            </div>
          </div>

          {/* Column 1: Products */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Products
            </h3>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li>
                <Link
                  href="/dashboard/customer/account"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Savings Accounts
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer/account"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Current Accounts
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer/transfers"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Instant Transfers
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer/loans"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Personal & Business Loans
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Dashboard & Portals */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Portals
            </h3>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li>
                <Link
                  href="/dashboard/customer"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Customer Banking
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/staff"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Bank Staff Portal
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/admin"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Admin Governance
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Secure Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Safety */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Legal & Safety
            </h3>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li>
                <Link href="/" className="hover:text-[var(--primary)] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-[var(--primary)] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-[var(--primary)] transition-colors">
                  Security Disclosures
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-[var(--primary)] transition-colors">
                  Fraud Protection
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Regulatory disclaimer & copyright */}
        <div className="mt-12 pt-8 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>© {currentYear} PayVibe Financial Technologies. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Bank-Grade 256-Bit SSL</span>
            <span>•</span>
            <span>FDIC Insured Partner Banking</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
