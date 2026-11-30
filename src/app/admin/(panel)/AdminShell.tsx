"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/rekap", label: "Rekap & Nilai", icon: BarChart3 },
  { href: "/admin/koreksi", label: "Koreksi Isian", icon: ClipboardCheck },
  { href: "/admin/lembar-kerja", label: "Lembar Kerja (PDF)", icon: FileText },
  { href: "/admin/ujian", label: "Ujian & Bank Soal", icon: BookOpen },
  { href: "/admin/siswa", label: "Siswa & Kelas", icon: Users },
  { href: "/admin/akun", label: "Pengaturan Akun", icon: Settings },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
  }

  const current =
    NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"))?.label ||
    "Workspace Guru";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#042f2e] via-[#0a3f3e] to-[#042423] text-white">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link
          href="/admin/rekap"
          className="flex items-center gap-3"
          onClick={() => setOpen(false)}
        >
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold tracking-wider text-white shadow-sm ring-1 ring-white/15"
            style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
          >
            CBT
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-white">Zumsada CBT</p>
            <p className="truncate text-[11px] text-teal-200/75">SMKS NU 2 Kedungpring</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg text-teal-200 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Active Period Card */}
      <div className="p-3.5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-md">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-teal-200/90">Tahun Pelajaran</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Aktif
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold tabular-nums text-white">2026/2027</span>
            <span className="rounded-md bg-teal-400/20 px-2 py-0.5 text-[10px] font-bold text-teal-200 ring-1 ring-teal-300/25">
              ASAS Ganjil
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
        <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-teal-200/50">
          Menu Utama
        </p>
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`group flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[13.5px] font-semibold transition ${
                active
                  ? "text-white shadow-[0_4px_12px_rgba(13,148,136,0.3)]"
                  : "text-teal-100/75 hover:bg-white/[0.07] hover:text-white"
              }`}
              style={
                active ? { background: "linear-gradient(135deg, #0d9488, #14b8a6)" } : undefined
              }
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-white" : "text-teal-300/70 group-hover:text-teal-200"
                }`}
                strokeWidth={2}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {active && <ChevronRight className="h-4 w-4 text-white/80" />}
            </Link>
          );
        })}
      </nav>

      {/* Footer Logout */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={logout}
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold text-teal-100/75 transition hover:bg-rose-500/20 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar dari akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#e2e8f0] lg:block">
        {sidebarContent}
      </aside>

      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu"
          />
          <aside className="absolute inset-y-0 left-0 w-64 max-w-[82vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-[#e2e8f0] bg-white/95 px-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#e2e8f0] text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0d9488]">
                Workspace Guru
              </p>
              <p className="text-sm font-bold text-[#0f172a]">{current}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs font-semibold text-[#64748b] sm:flex">
              <Calendar className="h-3.5 w-3.5 text-[#0d9488]" />
              <span>
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-xs font-extrabold text-[#0f766e]"
              title="Guru / Admin"
            >
              AD
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-5 md:px-6 md:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
