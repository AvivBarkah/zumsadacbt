"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Teks } from "@/components/Teks";

type Q = { id: string; no: number; tipe: string; teks: string; opsi: { key: string; teks: string }[] };
type Data = {
  nama: string; kelas: string; judul: string; selesai: boolean;
  serverNow?: number; mulai?: number; durasiMs?: number; toleransiMs?: number; minMs?: number;
  antiCheat?: WarnTipe[];
  questions?: Q[]; answers?: Record<string, string>;
};
type WarnTipe = "KELUAR" | "SPLIT_SCREEN" | "KELUAR_FULLSCREEN" | "COPY_PASTE" | "TOMBOL_BACK";
type WarnState = { tipe: WarnTipe; n: number; durasi?: number };

const WARN_COPY: Record<WarnTipe, { tag: string; title: string; body: (durasi?: number) => string; btn: string }> = {
  KELUAR: {
    tag: "Pindah Aplikasi / Tab",
    title: "Pindah Layar Terdeteksi",
    body: (dur) => `Anda keluar dari layar ujian selama ${dur ?? 0} detik. Aktivitas ini dicatat.`,
    btn: "Kembali ke Ujian",
  },
  SPLIT_SCREEN: {
    tag: "Layar Terbagi",
    title: "Split Screen Terdeteksi",
    body: () => "Dilarang membuka layar terbagi saat ujian. Kembalikan ke layar penuh.",
    btn: "Kembali ke Layar Penuh",
  },
  KELUAR_FULLSCREEN: {
    tag: "Layar Penuh",
    title: "Keluar dari Layar Penuh",
    body: () => "Ujian wajib berjalan dalam mode layar penuh. Silakan aktifkan kembali.",
    btn: "Masuk Layar Penuh",
  },
  COPY_PASTE: {
    tag: "Salin / Tempel",
    title: "Aksi Salin & Tempel Dilarang",
    body: () => "Fitur salin, tempel, dan klik kanan dinonaktifkan selama ujian.",
    btn: "Saya Mengerti",
  },
  TOMBOL_BACK: {
    tag: "Navigasi",
    title: "Tombol Kembali Dinonaktifkan",
    body: () => "Gunakan tombol Sebelumnya / Berikutnya di layar untuk berpindah soal.",
    btn: "Saya Mengerti",
  },
};

function formatTimer(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function Ujian() {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [ragu, setRagu] = useState<Record<string, boolean>>({});
  const [reviewChecked, setReviewChecked] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const [showModal, setShowModal] = useState(false);
  const [filterJenis, setFilterJenis] = useState<"ALL" | "PG" | "ISIAN">("ALL");
  const [showConfirm, setShowConfirm] = useState(false);
  const [now, setNow] = useState(0);
  const [warn, setWarn] = useState<WarnState | null>(null);
  const [fsPrompt, setFsPrompt] = useState(false);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState<"" | "ok" | "err">("");
  const [sending, setSending] = useState(false);
  const [autoSubmitFailed, setAutoSubmitFailed] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const offset = useRef(0);
  const dirty = useRef(false);
  const dirtyIds = useRef<Set<string>>(new Set());
  const ansRef = useRef(ans);
  const sent = useRef(false);
  ansRef.current = ans;

  const enterFullscreen = useCallback(async () => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        await el.requestFullscreen();
      }
    } catch {}
    setFsPrompt(false);
  }, []);

  useEffect(() => {
    if (!d?.mulai) return;
    const allowFs = (d.antiCheat ?? ["KELUAR_FULLSCREEN"]).includes("KELUAR_FULLSCREEN");
    if (!allowFs) return;
    const el = document.documentElement;
    if (!el.requestFullscreen || document.fullscreenElement) return;
    el.requestFullscreen().catch(() => setFsPrompt(true));
  }, [d?.mulai, d?.antiCheat]);

  useEffect(() => {
    const savedFont = Number(localStorage.getItem("cbt_font_size") || "16");
    if (savedFont >= 13 && savedFont <= 22) setFontSize(savedFont);
  }, []);

  const changeFont = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.max(13, Math.min(22, prev + delta));
      try { localStorage.setItem("cbt_font_size", String(next)); } catch {}
      return next;
    });
  };

  useEffect(() => {
    fetch("/api/ujian").then(async (r) => {
      if (r.status === 401) return router.replace("/");
      const j: Data = await r.json();
      if (j.selesai) return setD(j);
      offset.current = (j.serverNow || Date.now()) - Date.now();
      const local = JSON.parse(localStorage.getItem("cbt_ans_" + j.mulai) || "{}");
      const localRagu = JSON.parse(localStorage.getItem("cbt_ragu_" + j.mulai) || "{}");
      setAns({ ...local, ...(j.answers || {}) });
      setRagu(localRagu);
      setNow(Date.now() + offset.current);
      setD(j);
      if (sessionStorage.getItem("cbt_loaded")) {
        fetch("/api/pelanggaran", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tipe: "MUAT_ULANG" }),
        });
      }
      sessionStorage.setItem("cbt_loaded", "1");
    });
  }, [router]);

  const simpan = useCallback(async (kirim = false) => {
    if (!d?.mulai) return null;
    const keys = kirim ? Object.keys(ansRef.current) : Array.from(dirtyIds.current);
    if (!kirim && keys.length === 0) return { ok: true };
    const payload = kirim
      ? ansRef.current
      : Object.fromEntries(keys.map((k) => [k, ansRef.current[k] ?? ""]));
    try {
      const r = await fetch("/api/jawab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload, kirim }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        if (kirim) {
          dirtyIds.current.clear();
        } else {
          keys.forEach((k) => dirtyIds.current.delete(k));
        }
        dirty.current = dirtyIds.current.size > 0;
        setSaving("ok");
      } else if (!kirim) {
        setSaving("err");
      }
      return { ok: r.ok, ...j };
    } catch {
      if (!kirim) setSaving("err");
      return null;
    }
  }, [d?.mulai]);

  const selesaiKan = useCallback(() => {
    try {
      if (d) {
        const qsList = d.questions || [];
        const dijawab = qsList.filter((q) => (ansRef.current[q.id] || "").trim().length > 0).length;
        sessionStorage.setItem(
          "cbt_receipt",
          JSON.stringify({
            nama: d.nama,
            kelas: d.kelas,
            judul: d.judul,
            terjawab: dijawab,
            total: qsList.length,
            waktu: new Date().toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
          })
        );
      }
    } catch {}
    sessionStorage.removeItem("cbt_loaded");
    if (d?.mulai) {
      localStorage.removeItem("cbt_ans_" + d.mulai);
      localStorage.removeItem("cbt_ragu_" + d.mulai);
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    router.replace("/selesai");
  }, [d, router]);

  useEffect(() => {
    if (!d?.mulai) return;
    const t = setInterval(() => setNow(Date.now() + offset.current), 1000);
    const s = setInterval(() => { if (dirty.current) simpan(); }, 15000);
    return () => { clearInterval(t); clearInterval(s); };
  }, [d?.mulai, simpan]);

  useEffect(() => {
    if (d?.mulai) localStorage.setItem("cbt_ans_" + d.mulai, JSON.stringify(ans));
  }, [ans, d?.mulai]);

  useEffect(() => {
    if (d?.mulai) localStorage.setItem("cbt_ragu_" + d.mulai, JSON.stringify(ragu));
  }, [ragu, d?.mulai]);

  // Deteksi anti-cheat (mode peringatan + catat log, sesuai pengaturan ujian di admin)
  useEffect(() => {
    if (!d?.mulai) return;
    const ac = new Set<WarnTipe>(
      d.antiCheat ?? ["KELUAR", "SPLIT_SCREEN", "KELUAR_FULLSCREEN", "COPY_PASTE", "TOMBOL_BACK"]
    );
    if (ac.size === 0) return;

    let leftAt: number | null = null;
    let everFs = !!document.fullscreenElement;
    const lastSent: Record<string, number> = {};
    const baseW = window.innerWidth;
    const baseH = window.innerHeight;

    const logViolation = async (tipe: WarnTipe, durasi?: number) => {
      if (sent.current || !ac.has(tipe)) return;
      const nowMs = Date.now();
      if (tipe !== "KELUAR" && nowMs - (lastSent[tipe] || 0) < 3000) return;
      lastSent[tipe] = nowMs;
      const r = await fetch("/api/pelanggaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipe, durasi }),
      });
      const j = await r.json().catch(() => ({}));
      setWarn({ tipe, n: j.count || 1, durasi });
    };

    const cleanups: Array<() => void> = [];

    // 1. Pindah tab / minimize / pindah aplikasi
    if (ac.has("KELUAR")) {
      const left = () => { if (leftAt === null) leftAt = Date.now(); };
      const back = () => {
        if (leftAt === null || document.hidden) return;
        const durasi = Math.round((Date.now() - leftAt) / 1000);
        leftAt = null;
        if (durasi >= 1) logViolation("KELUAR", durasi);
      };
      const vis = () => (document.hidden ? left() : back());
      document.addEventListener("visibilitychange", vis);
      window.addEventListener("blur", left);
      window.addEventListener("focus", back);
      cleanups.push(() => {
        document.removeEventListener("visibilitychange", vis);
        window.removeEventListener("blur", left);
        window.removeEventListener("focus", back);
      });
    }

    // 2. Blokir Copy, Cut, Paste, Klik Kanan
    if (ac.has("COPY_PASTE")) {
      const blockCopy = (e: Event) => {
        e.preventDefault();
        logViolation("COPY_PASTE");
      };
      document.addEventListener("copy", blockCopy);
      document.addEventListener("cut", blockCopy);
      document.addEventListener("paste", blockCopy);
      document.addEventListener("contextmenu", blockCopy);
      cleanups.push(() => {
        document.removeEventListener("copy", blockCopy);
        document.removeEventListener("cut", blockCopy);
        document.removeEventListener("paste", blockCopy);
        document.removeEventListener("contextmenu", blockCopy);
      });
    }

    // 3. Keluar dari Fullscreen
    if (ac.has("KELUAR_FULLSCREEN")) {
      const onFsChange = () => {
        if (document.fullscreenElement) {
          everFs = true;
        } else if (everFs && !sent.current) {
          logViolation("KELUAR_FULLSCREEN");
        }
      };
      document.addEventListener("fullscreenchange", onFsChange);
      cleanups.push(() => document.removeEventListener("fullscreenchange", onFsChange));
    }

    // 4. Deteksi Split Screen (abaikan saat mengetik di textarea/input agar keyboard HP tidak memicu)
    if (ac.has("SPLIT_SCREEN")) {
      const onResize = () => {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === "TEXTAREA" || tag === "INPUT") return;
        if (window.innerWidth < baseW * 0.72 || window.innerHeight < baseH * 0.72) {
          logViolation("SPLIT_SCREEN");
        }
      };
      window.addEventListener("resize", onResize);
      cleanups.push(() => window.removeEventListener("resize", onResize));
    }

    // 5. Cegah tombol Back HP/Browser
    if (ac.has("TOMBOL_BACK")) {
      window.history.pushState({ cbtLock: true }, "", window.location.href);
      const onPopState = () => {
        window.history.pushState({ cbtLock: true }, "", window.location.href);
        logViolation("TOMBOL_BACK");
      };
      window.addEventListener("popstate", onPopState);
      cleanups.push(() => window.removeEventListener("popstate", onPopState));
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [d?.mulai, d?.antiCheat]);

  const endMain = d?.mulai ? d.mulai + (d.durasiMs || 0) : 0;
  const endAll = endMain + (d?.toleransiMs || 0);
  const minReach = d?.mulai ? d.mulai + (d.minMs || 0) : 0;
  const inTol = now > endMain;

  useEffect(() => {
    if (!d?.mulai || sent.current || autoSubmitFailed || !now) return;
    if (now >= endAll) {
      sent.current = true;
      setSending(true);
      simpan(true).then((r) => {
        if (r?.ok || r?.selesai) {
          selesaiKan();
        } else {
          sent.current = false;
          setSending(false);
          setAutoSubmitFailed(true);
        }
      });
    }
  }, [now, endAll, d?.mulai, autoSubmitFailed, simpan, selesaiKan]);

  useEffect(() => { if (d?.selesai) selesaiKan(); }, [d?.selesai, selesaiKan]);

  const qs = d?.questions || [];
  const totalSoal = qs.length;
  const soal = qs[currentIdx];

  const terjawabCount = useMemo(
    () => qs.filter((q) => (ans[q.id] || "").trim().length > 0).length,
    [ans, qs]
  );
  const raguCount = useMemo(
    () => qs.filter((q) => Boolean(ragu[q.id])).length,
    [ragu, qs]
  );
  const pgCount = useMemo(() => qs.filter((q) => q.tipe === "PG").length, [qs]);
  const isianCount = totalSoal - pgCount;
  const progressPercent = totalSoal ? Math.min(100, Math.round((terjawabCount / totalSoal) * 100)) : 0;

  const goTo = useCallback((i: number) => {
    setCurrentIdx(Math.max(0, Math.min(totalSoal - 1, i)));
    if (dirty.current) simpan();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [totalSoal, simpan]);

  const setAnswer = (id: string, val: string) => {
    dirty.current = true;
    dirtyIds.current.add(id);
    setSaving("");
    setAns((prev) => ({ ...prev, [id]: val }));
  };

  const toggleRagu = (id: string) => {
    setRagu((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 70 && currentIdx < totalSoal - 1) goTo(currentIdx + 1);
    else if (diff < -70 && currentIdx > 0) goTo(currentIdx - 1);
    touchStartX.current = null;
  };

  if (!d) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
        <div className="flex h-[60px] items-center justify-center border-b border-[#e2e8f0] bg-white px-4">
          <div className="h-4 w-48 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="mx-auto max-w-[820px] animate-pulse space-y-3.5 px-3 pt-3 sm:px-4">
          <div className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3">
            <div className="h-10 w-10 rounded-[12px] bg-teal-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-40 rounded bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
          </div>
          <div className="overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white p-5 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="h-8 w-24 rounded-lg bg-slate-200" />
              <div className="h-8 w-24 rounded-lg bg-slate-100" />
              <div className="h-8 w-24 rounded-lg bg-rose-100" />
            </div>
            <div className="space-y-2.5 border-b border-slate-100 pb-5">
              <div className="h-4 w-full rounded bg-slate-200" />
              <div className="h-4 w-5/6 rounded bg-slate-200" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
            </div>
            <div className="mt-5 space-y-3">
              <div className="h-14 w-full rounded-[12px] bg-slate-100" />
              <div className="h-14 w-full rounded-[12px] bg-slate-100" />
              <div className="h-14 w-full rounded-[12px] bg-slate-100" />
              <div className="h-14 w-full rounded-[12px] bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (d.selesai) return null;

  const isLastSoal = currentIdx === totalSoal - 1;
  const canSend = now >= minReach;
  const lvl = warn ? (warn.n >= 3 ? 3 : warn.n) : 0;

  async function kirim() {
    if (sending) return;
    setSending(true);
    const r = await simpan(true);
    if (r?.ok || r?.selesai) {
      sent.current = true;
      selesaiKan();
    } else {
      setSending(false);
      setShowConfirm(false);
      setMsg(r?.error || "Gagal mengirim. Periksa koneksi lalu coba lagi.");
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] select-none">
      {/* Minimalist Mobile App Topbar (60px, True Center — .cbt-topbar) */}
      <nav className="sticky top-0 z-30 flex h-[60px] items-center justify-center border-b border-[#e2e8f0] bg-white/95 px-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] sm:backdrop-blur-md">
        <div className="w-full max-w-[820px] text-center leading-tight">
          <div className="truncate text-[15px] font-bold tracking-[-0.01em] text-[#0f172a]">
            ASAS SMKS NU 2 KEDUNGPRING
          </div>
          <div className="truncate text-[11.5px] font-medium text-[#64748b]">
            TP 2026/2027 - GANJIL
          </div>
        </div>
      </nav>

      {/* Content Wrapper (.cbt-exam-wrapper) */}
      <section
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="mx-auto w-full max-w-[820px] px-3 pb-24 pt-3 sm:px-4"
      >
        {/* Student Info Card (.cbt-exam-student-card) */}
        <div className="mb-3.5 flex items-center justify-between gap-3 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_2px_12px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422A12.083 12.083 0 0112 21.5a12.083 12.083 0 01-6.16-10.922L12 14z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-bold leading-snug text-[#0f172a]">
                {d.nama.toUpperCase()}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] font-medium text-[#64748b]">
                <span>{d.kelas}</span>
                <span className="text-[#cbd5e1]">&bull;</span>
                <span className="truncate">{d.judul}</span>
                {saving === "ok" && <span className="text-[#059669]">✓</span>}
                {saving === "err" && <span className="text-[#e11d48]">!</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Main Exam Card (.cbt-exam-main-card) */}
        <div className="overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.04)]">
          {/* Progress Track (.cbt-progress-track) */}
          <div className="h-[4px] w-full overflow-hidden bg-[#e2e8f0]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                background: "linear-gradient(90deg, #0d9488, #14b8a6)",
              }}
            />
          </div>

          {/* 3-Column Exam Header (.cbt-exam-header) */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-b border-[#f1f5f9] bg-white px-3 py-2.5 sm:gap-2 sm:px-5 sm:py-3.5">
            {/* Left: Soal [N] / total + desktop chip */}
            <div className="flex min-w-0 items-center justify-start">
              <div className="inline-flex h-[34px] items-center gap-1 whitespace-nowrap text-[12.8px] font-semibold text-[#64748b] sm:h-[38px] sm:gap-1.5 sm:text-[14px]">
                <span>Soal</span>
                <span className="inline-flex h-[32px] min-w-[30px] items-center justify-center rounded-[8px] bg-[#0d9488] px-1.5 text-[13.5px] font-bold text-white sm:h-[36px] sm:min-w-[36px] sm:rounded-[10px] sm:px-2.5 sm:text-[14.5px]">
                  {soal ? soal.no : "-"}
                </span>
                <span className="font-medium text-[#64748b]">/ {totalSoal}</span>
              </div>
              <span className="ml-2 hidden items-center gap-1 rounded-full bg-[#d2f9f0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0f766e] md:inline-flex">
                ✓ {terjawabCount} terjawab
              </span>
            </div>

            {/* Center: Segmented A- | A+ (.cbt-font-controls) */}
            <div className="flex items-center justify-center">
              <div
                role="group"
                aria-label="Ukuran huruf"
                className="inline-flex h-[34px] items-center gap-[2px] rounded-[10px] border border-[#e2e8f0] bg-[#f1f5f9] p-[3px] sm:h-[38px] sm:rounded-[12px]"
              >
                <button
                  type="button"
                  onClick={() => changeFont(-1)}
                  title="Perkecil teks"
                  className="inline-flex h-[26px] min-w-[36px] items-center justify-center rounded-[7px] px-1.5 text-[13px] font-bold text-[#1e293b] transition active:scale-95 hover:bg-white hover:text-[#0f766e] hover:shadow-sm sm:h-[30px] sm:min-w-[44px] sm:rounded-[9px] sm:text-[14px]"
                >
                  A-
                </button>
                <span className="h-[16px] w-px bg-[#cbd5e1] sm:h-[18px]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => changeFont(1)}
                  title="Perbesar teks"
                  className="inline-flex h-[26px] min-w-[36px] items-center justify-center rounded-[7px] px-1.5 text-[13px] font-bold text-[#1e293b] transition active:scale-95 hover:bg-white hover:text-[#0f766e] hover:shadow-sm sm:h-[30px] sm:min-w-[44px] sm:rounded-[9px] sm:text-[14px]"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Right: Fixed-width Soft-Rose Timer Pill (.cbt-timer-pill) */}
            <div className="flex items-center justify-end">
              <div
                title={inTol ? "Waktu tambahan" : "Sisa waktu ujian"}
                className={`inline-flex h-[34px] min-w-[100px] items-center justify-center gap-1 whitespace-nowrap rounded-[10px] border border-[#fecdd3] bg-[#fff1f2] px-2 text-[12.8px] font-bold text-[#e11d48] sm:h-[38px] sm:min-w-[118px] sm:gap-1.5 sm:rounded-[12px] sm:px-3 sm:text-[14px] ${
                  inTol ? "animate-pulse" : ""
                }`}
              >
                <svg className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="inline-block w-[8ch] text-center font-mono tabular-nums tracking-[0.02em]">
                  {formatTimer(inTol ? endAll - now : endMain - now)}
                </span>
              </div>
            </div>
          </div>

          {/* Exam Body (.cbt-exam-body) */}
          {soal ? (
            <div className="p-5 pb-6 md:px-8 md:pb-8 md:pt-6" style={{ fontSize: `${fontSize}px` }}>
              {/* Bar Jenis Soal & Ragu-ragu */}
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {soal.tipe === "PG" ? "Pilihan Ganda" : "Uraian / Isian"}
                </span>
                <button
                  type="button"
                  onClick={() => toggleRagu(soal.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition active:scale-95 ${
                    ragu[soal.id]
                      ? "border-amber-400 bg-amber-100 text-amber-900 shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-300 hover:bg-amber-50/70"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      ragu[soal.id] ? "bg-amber-500" : "bg-slate-400"
                    }`}
                  />
                  <span>Ragu-ragu</span>
                </button>
              </div>

              {/* Question Text (.cbt-question-text) */}
              <div className="mb-6 border-b border-[#f1f5f9] pb-5 leading-[1.7] text-[#0f172a]">
                <Teks>{soal.teks}</Teks>
              </div>

              {/* Answers List (.cbt-answers-list) */}
              {soal.tipe === "PG" ? (
                <div className="space-y-[11px]">
                  {soal.opsi.map((opt, i) => {
                    const selected = ans[soal.id] === opt.key;
                    const letter = String.fromCharCode(65 + i);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAnswer(soal.id, opt.key)}
                        className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-[12px] border-[1.5px] px-3.5 py-3 text-left leading-[1.5] transition ${
                          selected
                            ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f172a] shadow-[0_2px_10px_rgba(13,148,136,0.1)]"
                            : "border-[#e2e8f0] bg-white text-[#1e293b] hover:border-[#99f6e4] hover:bg-[#f8fafc]"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[13.5px] font-bold transition ${
                            selected
                              ? "border-[#0d9488] bg-[#0d9488] text-white"
                              : "border-[#cbd5e1] bg-[#f1f5f9] text-[#475569]"
                          }`}
                        >
                          {letter}
                        </span>
                        <Teks className="min-w-0 flex-1">{opt.teks}</Teks>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="select-text">
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#64748b]">
                    Jawaban Uraian / Isian:
                  </label>
                  <textarea
                    rows={5}
                    value={ans[soal.id] || ""}
                    onChange={(e) => setAnswer(soal.id, e.target.value)}
                    placeholder="Tulis jawaban Anda di sini..."
                    className="w-full resize-y rounded-[12px] border-[1.5px] border-[#cbd5e1] bg-white p-3.5 leading-relaxed text-[#0f172a] outline-none transition focus:border-[#0d9488] focus:ring-4 focus:ring-[#0d9488]/15"
                    style={{ fontSize: `${fontSize}px` }}
                  />
                </div>
              )}

              {msg && (
                <div className="mt-4 rounded-[12px] border border-[#fecdd3] bg-[#fff1f2] p-3 text-sm text-[#e11d48]">
                  {msg}
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-[#64748b]">Soal belum tersedia.</div>
          )}
        </div>
      </section>

      {/* Sticky Thumb-Zone Bottom Navigation Dock (.cbt-sticky-dock) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e2e8f0] bg-white/95 px-3.5 py-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(15,23,42,0.06)] sm:backdrop-blur-md">
        <div className="mx-auto flex max-w-[820px] items-center justify-between gap-2">
          {/* Sebelumnya (.cbt-dock-prev) */}
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => goTo(currentIdx - 1)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#e2e8f0] bg-[#f1f5f9] px-4 text-[13.5px] font-semibold text-[#334155] transition active:scale-95 hover:bg-[#e2e8f0] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            <span>Sebelumnya</span>
          </button>

          {/* Daftar Soal (.cbt-dock-grid) */}
          <button
            type="button"
            onClick={() => setShowModal(true)}
            title="Daftar Nomor Soal"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#e2e8f0] bg-white px-4 text-[13.5px] font-semibold text-[#0f172a] transition active:scale-95 hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
              <path d="M1 2.5A1.5 1.5 0 012.5 1h3A1.5 1.5 0 017 2.5v3A1.5 1.5 0 015.5 7h-3A1.5 1.5 0 011 5.5v-3zm8 0A1.5 1.5 0 0110.5 1h3A1.5 1.5 0 0115 2.5v3A1.5 1.5 0 0113.5 7h-3A1.5 1.5 0 019 5.5v-3zm-8 8A1.5 1.5 0 012.5 9h3A1.5 1.5 0 017 10.5v3A1.5 1.5 0 015.5 15h-3A1.5 1.5 0 011 13.5v-3zm8 0A1.5 1.5 0 0110.5 9h3a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 019 13.5v-3z" />
            </svg>
            <span className="hidden sm:inline">Daftar Soal</span>
          </button>

          {/* Berikutnya / Selesai (.cbt-dock-next) */}
          {!isLastSoal ? (
            <button
              type="button"
              onClick={() => goTo(currentIdx + 1)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-semibold text-white shadow-[0_4px_12px_rgba(13,148,136,0.3)] transition active:scale-95"
              style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
            >
              <span>Berikutnya</span>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : canSend ? (
            <button
              type="button"
              onClick={() => { setMsg(""); setReviewChecked(false); setShowConfirm(true); }}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-semibold text-white shadow-[0_4px_12px_rgba(5,150,105,0.3)] transition active:scale-95"
              style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}
            >
              <span>Selesai</span>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              disabled
              title="Waktu minimal pengerjaan belum tercapai"
              className="inline-flex min-h-[42px] shrink-0 cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#e11d48]/80 px-4 font-mono text-[13px] font-bold text-white"
            >
              {formatTimer(minReach - now)}
            </button>
          )}
        </div>
      </div>

      {/* Modal Daftar Nomor Soal (.cbt-sheet-modal) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-[1px]"
            onClick={() => setShowModal(false)}
          />
          <div className="relative flex max-h-[85vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.2)]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#cbd5e1] px-5 py-3.5">
              <div>
                <h5 className="text-[16px] font-bold text-[#0f172a]">Daftar Nomor Soal</h5>
                <div className="mt-0.5 text-[12.5px] font-medium text-[#64748b]">
                  {terjawabCount} dari {totalSoal} soal terjawab
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] text-[#475569] transition hover:bg-[#e2e8f0] hover:text-[#0f172a]"
              >
                ✕
              </button>
            </div>

            {/* Filter Chips (.cbt-modal-filters) */}
            <div className="flex items-center justify-center gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5">
              {(
                [
                  ["ALL", "Semua", totalSoal],
                  ["PG", "PG", pgCount],
                  ["ISIAN", "Isian", isianCount],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterJenis(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    filterJenis === key
                      ? "bg-[#0d9488] text-white shadow-sm"
                      : "border border-[#e2e8f0] bg-white text-[#475569] hover:bg-[#f1f5f9]"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10.5px] font-bold ${
                      filterJenis === key ? "bg-white/20 text-white" : "bg-[#f1f5f9] text-[#64748b]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {/* Number Grid */}
            <div className="overflow-y-auto p-5">
              <div className="grid grid-cols-5 gap-2.5">
                {qs.map((item, idx) => {
                  if (filterJenis !== "ALL" && item.tipe !== filterJenis) return null;
                  const active = idx === currentIdx;
                  const val = (ans[item.id] || "").trim();
                  const done = val.length > 0;
                  const isRagu = Boolean(ragu[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        goTo(idx);
                        setShowModal(false);
                      }}
                      className={`relative flex h-[48px] items-center justify-center rounded-[10px] border text-[14px] font-bold transition active:scale-95 ${
                        active
                          ? "border-[#0d9488] bg-[#0d9488] text-white ring-2 ring-[#0d9488]/30 ring-offset-1"
                          : isRagu
                          ? "border-amber-400 bg-amber-50 text-amber-900"
                          : done
                          ? "border-[#10b981] bg-[#ecfdf5] text-[#059669]"
                          : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]"
                      }`}
                    >
                      <span>{item.no}</span>
                      {isRagu ? (
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white shadow-sm">
                          ?
                        </span>
                      ) : (
                        done && (
                          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#059669] text-[9px] font-bold text-white shadow-sm">
                            ✓
                          </span>
                        )
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend (.cbt-modal-legend) */}
            <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] bg-[#0d9488]" /> Aktif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border border-[#10b981] bg-[#ecfdf5]" /> Terjawab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border border-amber-400 bg-amber-50" /> Ragu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border border-[#cbd5e1] bg-white" /> Belum
              </span>
            </div>

            {/* Footer */}
            <div className="flex gap-2 border-t border-[#e2e8f0] p-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full border border-[#e2e8f0] bg-[#f1f5f9] text-[13.5px] font-semibold text-[#334155] hover:bg-[#e2e8f0]"
              >
                Tutup
              </button>
              {canSend && (
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setMsg(""); setReviewChecked(false); setShowConfirm(true); }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full text-[13.5px] font-semibold text-white"
                  style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}
                >
                  Selesai ✓
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Review Jawaban & Konfirmasi Selesai */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 bg-[#0f172a]/55 sm:backdrop-blur-xs"
            onClick={() => !sending && setShowConfirm(false)}
          />
          <div className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl sm:rounded-[20px]">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0f172a]">Review Jawaban &amp; Selesai</h3>
                <p className="text-[11.5px] text-[#64748b]">
                  Ketuk nomor soal jika ingin memeriksa kembali jawaban Anda
                </p>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => setShowConfirm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f1f5f9] text-sm font-bold text-[#64748b] hover:bg-[#e2e8f0] disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {/* Ringkasan 3 Status */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-2 py-2">
                  <div className="text-base font-extrabold tabular-nums text-[#059669]">{terjawabCount}</div>
                  <div className="text-[11px] font-semibold text-[#065f46]">Terjawab</div>
                </div>
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-2 py-2">
                  <div className="text-base font-extrabold tabular-nums text-amber-700">{raguCount}</div>
                  <div className="text-[11px] font-semibold text-amber-800">Ragu-ragu</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2">
                  <div className="text-base font-extrabold tabular-nums text-slate-700">
                    {Math.max(0, totalSoal - terjawabCount)}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">Kosong</div>
                </div>
              </div>

              {/* Grid Nomor Interaktif */}
              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6">
                {qs.map((item, idx) => {
                  const done = (ans[item.id] || "").trim().length > 0;
                  const isRagu = Boolean(ragu[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={sending}
                      onClick={() => {
                        goTo(idx);
                        setShowConfirm(false);
                      }}
                      className={`relative flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition active:scale-95 ${
                        isRagu
                          ? "border-amber-400 bg-amber-50 text-amber-900"
                          : done
                          ? "border-[#10b981] bg-[#ecfdf5] text-[#059669]"
                          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>{item.no}</span>
                      {isRagu ? (
                        <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-[8px] font-bold text-white">
                          ?
                        </span>
                      ) : (
                        done && (
                          <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#059669] text-[8px] font-bold text-white">
                            ✓
                          </span>
                        )
                      )}
                    </button>
                  );
                })}
              </div>

              {(terjawabCount < totalSoal || raguCount > 0) && (
                <div className="mt-4 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#92400e]">
                  {terjawabCount < totalSoal && (
                    <span>
                      Masih ada <strong>{totalSoal - terjawabCount} soal</strong> belum dijawab.{" "}
                    </span>
                  )}
                  {raguCount > 0 && (
                    <span>
                      Ada <strong>{raguCount} soal</strong> ditandai ragu-ragu.
                    </span>
                  )}
                </div>
              )}

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={reviewChecked}
                  onChange={(e) => setReviewChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#059669]"
                />
                <span>
                  Saya telah memeriksa seluruh jawaban dan yakin untuk mengakhiri ujian.
                </span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#e2e8f0] p-4">
              <button
                type="button"
                disabled={sending}
                onClick={() => setShowConfirm(false)}
                className="min-h-[42px] rounded-full border border-[#e2e8f0] bg-[#f1f5f9] text-sm font-semibold text-[#334155] disabled:opacity-50"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={sending || !reviewChecked}
                onClick={kirim}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}
              >
                {sending && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                <span>{sending ? "Mengirim..." : "Kirim & Selesai"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Gagal Auto-Submit Saat Waktu Habis */}
      {autoSubmitFailed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 sm:backdrop-blur-sm" />
          <div className="relative w-full max-w-xs rounded-[16px] bg-white p-6 text-center shadow-2xl">
            <h3 className="text-base font-bold text-[#e11d48]">Waktu Habis — Gagal Mengirim</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748b]">
              Koneksi sempat terputus saat mengirim jawaban akhir. Jawaban Anda masih aman tersimpan di perangkat ini.
            </p>
            <button
              type="button"
              disabled={sending}
              onClick={async () => {
                if (sending) return;
                setSending(true);
                const r = await simpan(true);
                if (r?.ok || r?.selesai) {
                  sent.current = true;
                  selesaiKan();
                } else {
                  setSending(false);
                }
              }}
              className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-white shadow-md disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
            >
              {sending && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              <span>{sending ? "Mengirim..." : "Coba Kirim Lagi"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Prompt Masuk Layar Penuh */}
      {fsPrompt && !warn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 sm:backdrop-blur-sm" />
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl">
            <div
              className="px-6 py-5 text-white"
              style={{ background: "linear-gradient(135deg, #042f2e, #0d9488)" }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                ASAS Ganjil 2026/2027
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Mode Layar Penuh</h2>
            </div>

            <div className="p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#64748b]">
                Ujian akan dijalankan dalam mode <b className="text-[#0f172a]">layar penuh</b>. Dilarang berpindah tab atau membuka aplikasi lain selama ujian berlangsung.
              </p>
              <button
                type="button"
                onClick={enterFullscreen}
                className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition active:scale-[0.99]"
                style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
              >
                <span>Masuk Layar Penuh</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Peringatan Pelanggaran Spesifik & Ringkas (Selaras Design System) */}
      {warn && (() => {
        const meta = WARN_COPY[warn.tipe];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/65 sm:backdrop-blur-sm" />
            <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl">
              <div
                className="px-6 py-4 text-white"
                style={{
                  background:
                    lvl === 1
                      ? "linear-gradient(135deg, #b45309, #d97706)"
                      : "linear-gradient(135deg, #9f1239, #e11d48)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-widest text-white/85">
                      {meta.tag} &bull; Peringatan ke-{warn.n}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold">{meta.title}</h2>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="p-5">
                <div
                  className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                    lvl === 1
                      ? "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                      : "border-[#fecdd3] bg-[#fff1f2] text-[#9f1239]"
                  }`}
                >
                  {meta.body(warn.durasi)}
                </div>

                {lvl >= 2 && (
                  <p className="mt-2.5 text-center text-[11px] font-semibold text-[#64748b]">
                    Tercatat atas nama <b className="text-[#0f172a]">{d.nama}</b> ({d.kelas})
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setWarn(null);
                    enterFullscreen();
                  }}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
                >
                  {meta.btn}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
