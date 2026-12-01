"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PayVibeLogo from "@/components/brand/PayVibeLogo";

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  return (
    <footer className="w-full border-t border-(--border) bg-(--surface) transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Brand Info */}
          <div className="sm:col-span-2 lg:col-span-1 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
            >
              <PayVibeLogo width={36} height={36} />
            </Link>
            <p className="text-sm text-(--text-secondary) max-w-xs leading-relaxed">
              PayVibe — Bank Smart. Live Better. Unified digital banking for
              accounts, transfers, deposits, withdrawals, and loans.
            </p>
          </div>

          {/* Column 1: Platform */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-(--text-primary)">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-(--text-muted)">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#security"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Security &amp; Trust
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Portals */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-(--text-primary)">
              Portals
            </h3>
            <ul className="space-y-2.5 text-sm text-(--text-muted)">
              <li>
                <Link
                  href="/login"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/customer"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/staff"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Staff Portal
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/admin"
                  className="hover:text-[#635BFF] dark:hover:text-[#8B83FF] transition-colors"
                >
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Controls */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-(--text-primary)">
              Safeguards
            </h3>
            <ul className="space-y-2.5 text-sm text-(--text-muted)">
              <li>KYC Verification Gates</li>
              <li>PIN-Protected Transfers</li>
              <li>ACID Ledger Transactions</li>
              <li>Governance Audit Logs</li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 pt-8 border-t border-(--border) flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-(--text-muted)">
          <p>&copy; {currentYear} PayVibe. All rights reserved.</p>
          <p>Bank Smart. Live Better.</p>
        </div>
      </div>
    </footer>
  );
}
