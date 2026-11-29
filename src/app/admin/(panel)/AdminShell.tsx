"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV = [
  { href: "/admin/rekap", label: "Rekap & Pelanggaran", icon: "📊" },
  { href: "/admin/koreksi", label: "Koreksi Isian", icon: "✍️" },
  { href: "/admin/ujian", label: "Ujian & Soal", icon: "📝" },
  { href: "/admin/siswa", label: "Data Siswa", icon: "👥" },
  { href: "/admin/akun", label: "Pengaturan Akun", icon: "⚙️" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
  }

  const current = NAV.find((n) => pathname.startsWith(n.href))?.label || "Dashboard Admin";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-sm font-extrabold text-white shadow-sm">
          NU
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-slate-900">Zumsada CBT</div>
          <div className="truncate text-[11px] text-slate-500">SMKS NU 2 Kedungpring</div>
        </div>
      </div>

      {/* Active Academic Period Card (GarudaCBT signature) */}
      <div className="p-3">
        <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-teal-800">Tahun Pelajaran</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Aktif
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-slate-900">2026/2027</span>
            <span className="rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
              ASAS Ganjil
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
        <div className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Menu Utama
        </div>
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
        <strong className="text-slate-600">Zumsada CBT</strong> · ASAS 2026
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {open && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[80vw] shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu"
            >
              ☰
            </button>
            <span className="font-bold text-slate-800">{current}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600"
          >
            Keluar
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
