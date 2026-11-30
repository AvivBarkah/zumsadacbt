"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";

const NAV = [
  { href: "/admin/rekap", label: "Rekap & Nilai", short: "Rekap", icon: BarChart3 },
  { href: "/admin/koreksi", label: "Koreksi Jawaban", short: "Koreksi", icon: ClipboardCheck },
  { href: "/admin/ujian", label: "Ujian & Bank Soal", short: "Ujian", icon: BookOpenCheck },
  { href: "/admin/siswa", label: "Siswa & Kelas", short: "Siswa", icon: Users },
  { href: "/admin/akun", label: "Pengaturan", short: "Pengaturan", icon: Settings },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
  }

  const current = NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"))?.label || "Workspace Guru";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#fdfefe]">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5">
        <Link href="/admin/rekap" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#0f766e] text-sm font-extrabold text-white shadow-[0_8px_18px_rgba(15,118,110,.18)]">
            NU
          </div>
          <div>
            <p className="text-[13px] font-extrabold tracking-tight text-slate-950">Zumsada CBT</p>
            <p className="text-[10.5px] font-medium text-slate-500">SMKS NU 2 Kedungpring</p>
          </div>
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Tutup menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-3 pt-4">
        <div className="rounded-xl border border-teal-100 bg-teal-50/65 px-3 py-3">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase text-teal-800">Tahun Pelajaran</span>
            <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Aktif
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-extrabold text-slate-900">2026/2027</span>
            <span className="rounded-md bg-[#0f766e] px-2 py-1 text-[9.5px] font-bold text-white">ASAS GANJIL</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2 text-[10px] font-bold uppercase text-slate-400">Menu Utama</p>
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`group flex min-h-11 items-center gap-3 rounded-lg px-3 text-[13.5px] font-semibold transition ${
                active
                  ? "bg-[#0f766e] text-white shadow-[0_6px_14px_rgba(15,118,110,.16)]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${active ? "text-teal-100" : "text-slate-400 group-hover:text-slate-700"}`} strokeWidth={2} />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRight className="h-4 w-4 text-teal-100" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/80 p-3">
        <button type="button" onClick={logout} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-[13.5px] font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700">
          <LogOut className="h-[18px] w-[18px]" />
          Keluar dari akun
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-slate-200/80 bg-white lg:block">
        {sidebarContent}
      </aside>

      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-label="Tutup menu" />
          <aside className="absolute inset-y-0 left-0 w-[278px] max-w-[86vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden" aria-label="Buka menu">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Workspace Guru</p>
              <p className="text-sm font-extrabold text-slate-900">{current}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 sm:flex">
              <CalendarClock className="h-4 w-4 text-teal-700" />
              30 Nov 2026
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-xs font-extrabold text-white" title="Guru / Admin">GA</div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-5 md:px-6 md:py-7">{children}</main>
      </div>
    </div>
  );
}
