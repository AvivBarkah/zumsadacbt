"use client";

import Link from "next/link";
import { BadgeCheck, ChevronLeft, LogOut, Users } from "lucide-react";

type StudentTopbarProps = {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  examMode?: boolean;
  onLogout?: () => void;
};

export function StudentTopbar({
  title = "ASAS SMKS NU 2 KEDUNGPRING",
  subtitle = "TP 2026/2027 - GANJIL",
  backHref,
  backLabel = "Beranda",
  examMode = false,
  onLogout,
}: StudentTopbarProps) {
  return (
    <nav className="sticky top-0 z-30 flex h-[60px] items-center border-b border-[#e2e8f0] bg-white/95 px-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] sm:backdrop-blur-md">
      <div
        className={`mx-auto flex w-full max-w-[960px] items-center gap-3 ${
          examMode ? "justify-center" : "justify-between"
        }`}
      >
        <div
          className={`flex min-w-0 items-center gap-3 ${
            examMode ? "justify-center text-center" : "justify-start text-left"
          }`}
        >
          {!examMode && backHref && (
            <Link
              href={backHref}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] text-[13px] font-semibold text-[#334155] transition hover:border-[#cbd5e1] hover:bg-[#f1f5f9] hover:text-[#0f172a] sm:w-auto sm:px-3.5"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          )}

          <div className="min-w-0 leading-tight">
            <div className="truncate text-[15px] font-bold tracking-[-0.01em] text-[#0f172a]">
              {title}
            </div>
            <div className="truncate text-[11.5px] font-medium text-[#64748b]">
              {subtitle}
            </div>
          </div>
        </div>

        {!examMode && onLogout && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] text-[13px] font-semibold text-[#b91c1c] transition hover:border-[#fca5a5] hover:bg-[#fee2e2] hover:text-[#991b1b] sm:w-auto sm:px-3.5"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

type StudentProfileCardProps = {
  nama: string;
  kelas: string;
  metaLabel?: string;
};

export function StudentProfileCard({
  nama,
  kelas,
  metaLabel,
}: StudentProfileCardProps) {
  const initials = nama
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="mb-4 flex items-center gap-3.5 rounded-[16px] border border-[#e2e8f0] bg-white px-4 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="grid h-[48px] w-[48px] shrink-0 place-items-center rounded-full border-2 border-[#ccfbf1] bg-[#f0fdfa] text-sm font-extrabold text-[#0f766e]">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[15px] font-bold leading-snug text-[#0f172a]">
          {nama}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {metaLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#475569]">
              <BadgeCheck className="h-3.5 w-3.5" />
              <span>{metaLabel}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#d2f9f0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0f766e]">
            <Users className="h-3.5 w-3.5" />
            <span>{kelas}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
