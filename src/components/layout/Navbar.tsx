"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { QUICK_SEARCH_ITEMS } from "./adminNav";

type NavbarProps = {
  onToggleSidebar: () => void;
  userName?: string;
  userRole?: string;
  onLogout: () => void;
};

export default function Navbar({
  onToggleSidebar,
  userName = "Administrator",
  userRole = "Guru / Panitia CBT",
  onLogout,
}: NavbarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState("--:--");
  const [dateText, setDateText] = useState("");

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Sync Dark Mode dari localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("zumsadaCBT.darkMode") === "1";
      setIsDark(saved);
      document.documentElement.classList.toggle("dark", saved);
    } catch {}
  }, []);

  // Jam & Tanggal live
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
      setDateText(
        now.toLocaleDateString("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Shortcut Ctrl+K untuk Quick Search & tutup dropdown saat klik di luar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  const filteredSearch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_SEARCH_ITEMS;
    return QUICK_SEARCH_ITEMS.filter(
      (item) => item.title.toLowerCase().includes(q) || item.keywords.includes(q)
    );
  }, [query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, searchOpen]);

  const toggleDarkMode = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("zumsadaCBT.darkMode", next ? "1" : "0");
    } catch {}
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const initials = userName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <header className="no-print relative z-20 flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[#e2e8f0] bg-white px-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-slate-900 sm:px-4">
      {/* Left: Toggle Sidebar + Quick Search */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle Sidebar"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#475569] transition hover:bg-slate-100 hover:text-[#0f172a] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>

        {/* Quick Search */}
        <div ref={searchRef} className="relative w-full max-w-[210px] sm:max-w-[300px] md:max-w-[340px]">
          <div
            className={`flex h-[34px] items-center rounded-full border px-3 transition ${
              searchOpen
                ? "border-[#0d9488] bg-white ring-3 ring-[#0d9488]/15 dark:border-teal-500 dark:bg-slate-950"
                : "border-[#e2e8f0] bg-[#f1f5f9] dark:border-slate-700 dark:bg-slate-950"
            }`}
          >
            <Search
              className={`mr-2 h-3.5 w-3.5 shrink-0 ${
                searchOpen ? "text-[#0d9488] dark:text-teal-400" : "text-[#64748b] dark:text-slate-400"
              }`}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIdx((i) => Math.min(filteredSearch.length - 1, i + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIdx((i) => Math.max(0, i - 1));
                } else if (e.key === "Enter" && filteredSearch[activeIdx]) {
                  e.preventDefault();
                  router.push(filteredSearch[activeIdx].href);
                  setSearchOpen(false);
                }
              }}
              placeholder="Cari menu, siswa, soal..."
              aria-label="Pencarian cepat"
              className="w-full min-w-0 bg-transparent text-[12.8px] text-[#1e293b] outline-none placeholder:text-[#64748b] dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Hapus pencarian"
                className="ml-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <kbd className="ml-1.5 hidden shrink-0 rounded-full border border-slate-300/60 bg-slate-200/50 px-2 py-0.5 text-[10.5px] font-medium text-[#64748b] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 md:inline-block">
              Ctrl+K
            </kbd>
          </div>

          {searchOpen && (
            <div
              role="listbox"
              className="absolute left-0 top-[calc(100%+8px)] z-50 max-h-[380px] w-[360px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[14px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_16px_40px_-8px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900"
            >
              {filteredSearch.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-[#64748b] dark:text-slate-400">
                  Menu tidak ditemukan untuk &ldquo;{query}&rdquo;
                </div>
              ) : (
                filteredSearch.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIdx;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => setSearchOpen(false)}
                      className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition ${
                        isActive
                          ? "bg-[#0d9488]/12 dark:bg-teal-500/15"
                          : "hover:bg-[#f1f5f9] dark:hover:bg-slate-800/70"
                      }`}
                    >
                      <span
                        className={`inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg transition ${
                          isActive
                            ? "bg-[#0d9488] text-white"
                            : "bg-[#f1f5f9] text-[#0d9488] dark:bg-slate-800 dark:text-teal-400"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-[#1e293b] dark:text-slate-100">
                          {item.title}
                        </span>
                        <span className="block truncate text-[11px] text-[#64748b] dark:text-slate-400">
                          {item.group} &middot; {item.subtitle}
                        </span>
                      </span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 text-[#0d9488] transition ${
                          isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}
                      />
                    </Link>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Date/Clock, Fullscreen, Dark Mode, Profile Dropdown */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div
          title="Tanggal & Waktu Saat Ini"
          className="hidden h-[34px] items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f1f5f9] px-3 text-[12px] font-medium text-[#64748b] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 lg:inline-flex"
        >
          <Calendar className="h-3.5 w-3.5 text-[#0d9488] dark:text-teal-400" />
          <span>{dateText}</span>
          <span>&middot;</span>
          <strong className="font-semibold tabular-nums text-[#1e293b] dark:text-slate-100">
            {clockText}
          </strong>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          aria-label="Layar Penuh"
          className="hidden h-[34px] w-[34px] items-center justify-center rounded-full border border-[#e2e8f0] bg-[#f1f5f9] text-[#475569] transition hover:border-[#0d9488] hover:bg-[#0d9488]/10 hover:text-[#0d9488] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-teal-300 sm:inline-flex"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={toggleDarkMode}
          title={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
          aria-label="Toggle Dark Mode"
          className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border transition ${
            isDark
              ? "border-slate-700 bg-slate-950 text-amber-400 hover:border-amber-400 hover:bg-amber-400/15"
              : "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569] hover:border-[#0d9488] hover:bg-[#0d9488]/10 hover:text-[#0d9488]"
          }`}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-expanded={profileOpen}
            className="inline-flex h-[36px] items-center gap-2 rounded-full border border-[#e2e8f0] bg-white pl-1 pr-1 md:pr-2.5 text-[#1e293b] transition hover:border-[#0d9488]/40 hover:bg-[#f1f5f9] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <span className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full border border-[#ccfbf1] bg-[#f0fdfa] text-[11px] font-extrabold text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-950 dark:text-teal-300">
              {initials}
            </span>
            <span className="hidden max-w-[140px] truncate text-[12.8px] font-semibold md:inline">
              {userName}
            </span>
            <ChevronDown className="hidden h-3 w-3 text-[#64748b] dark:text-slate-400 md:inline" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[230px] rounded-[13px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_12px_28px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-1.5 flex items-center gap-2.5 border-b border-[#e2e8f0] px-2.5 pb-2.5 pt-1.5 dark:border-slate-800">
                <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full border border-[#ccfbf1] bg-[#f0fdfa] text-xs font-extrabold text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-950 dark:text-teal-300">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-[#1e293b] dark:text-white">
                    {userName}
                  </p>
                  <p className="truncate text-[11.5px] text-[#64748b] dark:text-slate-400">
                    {userRole}
                  </p>
                </div>
              </div>

              <Link
                href="/admin/akun"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#1e293b] hover:bg-[#f1f5f9] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <UserRound className="h-4 w-4 text-[#64748b]" />
                <span>Profil &amp; Akun</span>
              </Link>
              <Link
                href="/admin/ujian"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#1e293b] hover:bg-[#f1f5f9] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#64748b]" />
                <span>Kelola Ujian</span>
              </Link>
              <Link
                href="/admin/rekap"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#1e293b] hover:bg-[#f1f5f9] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Settings className="h-4 w-4 text-[#64748b]" />
                <span>Rekap &amp; Nilai</span>
              </Link>

              <div className="my-1 h-px bg-[#e2e8f0] dark:bg-slate-800" />

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-[#dc2626] hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
