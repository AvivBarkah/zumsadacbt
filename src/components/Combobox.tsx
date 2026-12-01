"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { UserPlus } from "lucide-react";

export type ComboboxOption = {
  value: string;
  label: string;
  sub?: string;
  badge?: string;
  tag?: { text: string; tone?: "sky" | "rose" | "teal" };
};

type Props = {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  emptyText?: string;
  searchable?: boolean;
  footerAction?: { label: string; onClick: () => void };
};

export default function Combobox({
  options,
  value,
  onChange,
  placeholder = "Pilih...",
  searchPlaceholder = "Ketik untuk mencari...",
  disabled = false,
  emptyText = "Data tidak ditemukan",
  searchable = true,
  footerAction,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sub && o.sub.toLowerCase().includes(q)) ||
        (o.badge && o.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const isMobile = window.innerWidth < 768;
    const rafId = searchable
      ? window.requestAnimationFrame(() => {
          inputRef.current?.focus({ preventScroll: true });
        })
      : 0;
    const scrollTimer = window.setTimeout(
      () => {
        rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      searchable && isMobile ? 160 : 10
    );

    const vv = window.visualViewport;
    let minVvHeight = vv ? vv.height : window.innerHeight;
    const onVvResize = () => {
      if (!vv) return;
      if (vv.height < minVvHeight) {
        minVvHeight = vv.height;
      } else if (vv.height - minVvHeight > 120) {
        setOpen(false);
      }
    };
    if (searchable && isMobile && vv) {
      vv.addEventListener("resize", onVvResize);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(scrollTimer);
      if (searchable && isMobile && vv) {
        vv.removeEventListener("resize", onVvResize);
      }
    };
  }, [open, searchable]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      onChange(filtered[activeIdx].value);
      setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative scroll-mt-16" onKeyDown={handleKeyDown}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`flex h-[46px] w-full items-center justify-between gap-2 rounded-xl border-2 px-3.5 text-left text-sm transition ${disabled
          ? "cursor-not-allowed border-[#0d9488]/50 bg-[#f0fdfa]/50 text-slate-500"
          : open
            ? "border-[#0d9488] bg-white ring-4 ring-[#0d9488]/20"
            : "border-[#0d9488]/50 bg-white hover:border-[#0d9488]/80"
          }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {selected?.badge && (
            <span className="shrink-0 rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
              {selected.badge}
            </span>
          )}
          <span className={`truncate ${selected ? "font-medium text-slate-900" : "text-slate-400"}`}>
            {selected ? selected.label : placeholder}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              title="Hapus pilihan"
            >
              ✕
            </span>
          )}
          <svg
            className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {open && (
        <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg md:absolute md:left-0 md:right-0 md:z-40 md:shadow-xl">
          {/* Search Input */}
          {searchable && (
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
            <svg
              className="h-4 w-4 shrink-0 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
              />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => {
                if (window.innerWidth >= 768) return;
                window.setTimeout(() => {
                  if (!rootRef.current?.contains(document.activeElement)) {
                    setOpen(false);
                  }
                }, 150);
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>
          )}

          {/* Options List */}
          <ul className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-400">{emptyText}</li>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIdx;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition ${isSelected
                        ? "bg-teal-50 font-semibold text-teal-900"
                        : isActive
                          ? "bg-slate-100 text-slate-900"
                          : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {opt.badge && (
                          <span
                            className={`flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-bold ${isSelected
                              ? "bg-teal-600 text-white"
                              : "bg-slate-100 text-slate-600"
                              }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate">{opt.label}</div>
                          {opt.sub && (
                            <div className="truncate text-[11px] text-slate-400">{opt.sub}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {opt.tag && (
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                              opt.tag.tone === "sky"
                                ? "border-sky-200 bg-sky-50 text-sky-700"
                                : opt.tag.tone === "rose"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-teal-200 bg-teal-50 text-teal-700"
                            }`}
                          >
                            {opt.tag.text}
                          </span>
                        )}
                        {isSelected && (
                          <svg
                            className="h-4 w-4 shrink-0 text-teal-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {footerAction && (
            <div className="border-t border-slate-200/80 bg-slate-50/70 p-2">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  footerAction.onClick();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0d9488]/45 bg-[#ccfbf1]/70 px-3 py-2 text-xs font-bold text-[#0f766e] shadow-xs transition hover:bg-[#0d9488] hover:text-white"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                <span>{footerAction.label}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
