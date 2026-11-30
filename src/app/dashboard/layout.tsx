import React from "react";
import DashboardSidebar from "@/components/shared/DashboardSidebar";
import DashboardTopbar from "@/components/shared/DashboardTopbar";
import { DashboardLayoutProvider } from "@/components/shared/DashboardLayoutContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardLayoutProvider>
      <div className="flex min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
        {/* Unified Responsive Collapsible Sidebar */}
        <DashboardSidebar />

        {/* Main Dashboard Canvas with Modern Topbar */}
        <div className="flex flex-1 flex-col min-w-0">
          <DashboardTopbar />
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </DashboardLayoutProvider>
  );
}
