"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Layers, X } from "lucide-react";
import { ADMIN_NAV_GROUPS } from "./adminNav";

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  appName?: string;
  schoolName?: string;
  academicYear?: string;
  semesterLabel?: string;
  version?: string;
};

export default function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  appName = "Zumsada CBT",
  schoolName = "SMKS NU 2 Kedungpring",
  academicYear = "2026/2027",
  semesterLabel = "ASAS Ganjil",
  version = "1.0",
}: SidebarProps) {
  const pathname = usePathname();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  // Otomatis buka parent submenu yang sesuai dengan route aktif
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        if (item.submenu) {
          const matched = item.submenu.some(
            (sub) => pathname === sub.href || pathname.startsWith(sub.href + "/")
          );
          if (matched) next[item.name] = true;
        }
      }
    }
    setOpenMenus((prev) => ({ ...prev, ...next }));
  }, [pathname]);

  // Tutup drawer mobile saat berpindah halaman
  useEffect(() => {
    onCloseMobile();
  }, [pathname, onCloseMobile]);

  const toggleMenu = (name: string) => {
    setOpenMenus((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const renderInner = (isMobileDrawer: boolean) => {
    const isMini = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col bg-white text-[#1e293b] dark:bg-slate-900 dark:text-slate-100">
        {/* Brand Header (52px sejajar Navbar) */}
        <div
          className={`flex h-[52px] shrink-0 items-center justify-between border-b border-[#e2e8f0] px-3 dark:border-slate-800 ${
            isMini ? "lg:justify-center lg:group-hover/sidebar:justify-between" : ""
          }`}
        >
          <Link
            href="/admin/dashboard"
            className={`flex min-w-0 items-center gap-2.5 ${
              isMini ? "lg:justify-center lg:group-hover/sidebar:justify-start" : ""
            }`}
          >
            <div className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg bg-[#0d9488] text-[11px] font-extrabold tracking-tight text-white">
              CBT
            </div>
            <div
              className={`min-w-0 leading-tight ${
                isMini ? "lg:hidden lg:group-hover/sidebar:block" : ""
              }`}
            >
              <p className="truncate text-[14px] font-bold tracking-tight text-[#0f172a] dark:text-white">
                {appName}
              </p>
              <p className="truncate text-[10.5px] font-medium text-[#64748b] dark:text-slate-400">
                {schoolName}
              </p>
            </div>
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4">
          {/* Kartu Periode Akademik (Soft Teal Flat, di atas HOME) */}
          <Link
            href="/admin/ujian"
            title="Kelola Jadwal & Ujian"
            className={`mt-3 mb-1 flex flex-col gap-1.5 rounded-[10px] border border-[#0d9488]/25 bg-[#f0fdfa] p-2.5 transition hover:border-[#0d9488]/50 dark:border-teal-500/30 dark:bg-teal-950/40 ${
              isMini ? "lg:hidden lg:group-hover/sidebar:flex" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e] dark:text-teal-300">
                Tahun Pelajaran
              </span>
              <span className="inline-flex items-center gap-1.5 pr-0.5 text-[10px] font-semibold text-[#0d9488] dark:text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981] ring-2 ring-[#10b981]/25" />
                Aktif
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold tabular-nums tracking-tight text-[#0f172a] dark:text-white">
                {academicYear}
              </span>
              <span className="rounded-md border border-[#0d9488]/25 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#0f766e] dark:border-teal-400/30 dark:bg-slate-900/70 dark:text-teal-300">
                {semesterLabel}
              </span>
            </div>
          </Link>

          {/* Menu Groups */}
          <nav className="mt-1 space-y-1" aria-label="Menu Admin">
            {ADMIN_NAV_GROUPS.map((group) => (
              <div key={group.header}>
                <p
                  className={`px-2.5 pb-1.5 pt-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#64748b] dark:text-slate-400 ${
                    isMini ? "lg:hidden lg:group-hover/sidebar:block" : ""
                  }`}
                >
                  {group.header}
                </p>

                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;

                    if (item.submenu) {
                      const hasActiveChild = item.submenu.some(
                        (sub) => pathname === sub.href || pathname.startsWith(sub.href + "/")
                      );
                      const isExpanded = Boolean(openMenus[item.name]);

                      return (
                        <li key={item.name}>
                          <button
                            type="button"
                            onClick={() => toggleMenu(item.name)}
                            className={`flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2 text-[13px] font-medium transition ${
                              hasActiveChild
                                ? "bg-[#0d9488] font-semibold text-white shadow-sm"
                                : "text-[#1e293b] hover:bg-[#f1f5f9] dark:text-slate-200 dark:hover:bg-slate-800/70"
                            } ${
                              isMini
                                ? "lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-3"
                                : ""
                            }`}
                          >
                            <Icon className="h-[17px] w-[17px] shrink-0" />
                            <span
                              className={`flex-1 truncate text-left ${
                                isMini ? "lg:hidden lg:group-hover/sidebar:inline" : ""
                              }`}
                            >
                              {item.name}
                            </span>
                            <ChevronLeft
                              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                                isExpanded ? "-rotate-90" : ""
                              } ${isMini ? "lg:hidden lg:group-hover/sidebar:inline" : ""}`}
                            />
                          </button>

                          {isExpanded && (
                            <ul
                              className={`mt-0.5 space-y-0.5 pl-2.5 ${
                                isMini ? "lg:hidden lg:group-hover/sidebar:block" : ""
                              }`}
                            >
                              {item.submenu.map((sub) => {
                                const SubIcon = sub.icon;
                                const subActive =
                                  pathname === sub.href || pathname.startsWith(sub.href + "/");
                                return (
                                  <li key={sub.href}>
                                    <Link
                                      href={sub.href}
                                      className={`flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-[12.8px] transition ${
                                        subActive
                                          ? "bg-[#0d9488]/12 font-semibold text-[#0d9488] dark:bg-teal-500/15 dark:text-teal-300"
                                          : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a] dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                                      }`}
                                    >
                                      <SubIcon className="h-4 w-4 shrink-0" />
                                      <span className="truncate">{sub.name}</span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    }

                    const isActive =
                      item.href &&
                      (pathname === item.href || pathname.startsWith(item.href + "/"));

                    return (
                      <li key={item.name}>
                        <Link
                          href={item.href || "#"}
                          className={`flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-[13px] font-medium transition ${
                            isActive
                              ? "bg-[#0d9488] font-semibold text-white shadow-sm"
                              : "text-[#1e293b] hover:bg-[#f1f5f9] dark:text-slate-200 dark:hover:bg-slate-800/70"
                          } ${
                            isMini
                              ? "lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-3"
                              : ""
                          }`}
                        >
                          <Icon className="h-[17px] w-[17px] shrink-0" />
                          <span
                            className={`truncate ${
                              isMini ? "lg:hidden lg:group-hover/sidebar:inline" : ""
                            }`}
                          >
                            {item.name}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer (44px sejajar Main Footer) */}
        <div
          className={`flex h-[44px] shrink-0 items-center gap-2 border-t border-[#e2e8f0] bg-white px-3 text-[12.5px] text-[#64748b] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 ${
            isMini ? "lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-3" : ""
          }`}
          title={`${appName} v.${version}`}
        >
          <Layers className="h-4 w-4 shrink-0 text-[#0d9488] dark:text-teal-400" />
          <span
            className={`truncate ${
              isMini ? "lg:hidden lg:group-hover/sidebar:inline" : ""
            }`}
          >
            <strong className="font-bold text-[#1e293b] dark:text-slate-200">{appName}</strong>{" "}
            <span className="opacity-80">v.{version}</span>
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar (Pure Grid Cell / Mini Collapse + Hover Expand) */}
      <aside
        className={`no-print group/sidebar relative z-30 hidden h-full border-r border-[#e2e8f0] bg-white transition-[width] duration-200 dark:border-slate-800 dark:bg-slate-900 lg:block ${
          collapsed
            ? "w-[74px] hover:w-[250px] hover:shadow-[8px_0_28px_rgba(15,23,42,0.14)]"
            : "w-[250px]"
        }`}
      >
        {renderInner(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={onCloseMobile}
            className="absolute inset-0 bg-slate-950/55"
          />
          <aside className="absolute inset-y-0 left-0 w-[264px] max-w-[84vw] border-r border-[#e2e8f0] shadow-2xl dark:border-slate-800">
            {renderInner(true)}
          </aside>
        </div>
      )}
    </>
  );
}
