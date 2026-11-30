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
    <footer className="w-full border-t border-[var(--border)] bg-[var(--surface)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="sm:col-span-2 lg:col-span-2 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
            >
              <PayVibeLogo width={40} height={40} />
            </Link>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
              PayVibe — Bank Smart. Live Better. Modern digital banking for
              accounts, fund transfers, deposits, withdrawals, and loan
              management.
            </p>
          </div>

          {/* Column 1: Navigation */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link
                  href="/"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#security"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Security &amp; Trust
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Portals */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Access
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link
                  href="/login"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/staff"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Staff Portal
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/admin"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>&copy; {currentYear} PayVibe. All rights reserved.</p>
          <p>Bank Smart. Live Better.</p>
        </div>
      </div>
    </footer>
  );
}
