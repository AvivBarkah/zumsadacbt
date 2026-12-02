"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

type DashboardShellProps = {
  children: React.ReactNode;
  userName?: string;
  userRole?: string;
};

export default function DashboardShell({
  children,
  userName = "Administrator",
  userRole = "Guru / Panitia CBT",
}: DashboardShellProps) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("zumsadaCBT.sidebarCollapsed") === "1");
    } catch {}
  }, []);

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("zumsadaCBT.sidebarCollapsed", next ? "1" : "0");
        } catch {}
        return next;
      });
    }
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleLogout = useCallback(async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f5f9] text-[#1e293b] dark:bg-slate-950 dark:text-slate-100 lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={handleCloseMobile}
      />

      {/* Right Column: Navbar (52px) + Scrollable Main + Footer (44px) */}
      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        <Navbar
          onToggleSidebar={handleToggleSidebar}
          userName={userName}
          userRole={userRole}
          onLogout={handleLogout}
        />

        <main className="flex-1 overflow-x-hidden lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl px-3.5 py-4 sm:px-5 sm:py-5 md:px-6 md:py-6">
            {children}
          </div>
        </main>

        <footer className="no-print flex h-[44px] shrink-0 items-center justify-between border-t border-[#e2e8f0] bg-white px-4 text-[12px] text-[#64748b] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:px-5">
          <span className="truncate">SMKS NU 2 Kedungpring</span>
          <span className="hidden sm:inline">
            <strong className="font-semibold text-[#1e293b] dark:text-slate-200">
              Copyright &copy; {new Date().getFullYear()}{" "}
              <span className="text-[#0d9488] dark:text-teal-400">Barkah Techno</span>.
            </strong>{" "}
            All rights reserved.
          </span>
        </footer>
      </div>
    </div>
  );
}
