"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Kop from "@/components/Kop";
import { Teks } from "@/components/Teks";

type Q = { id: string; no: number; tipe: string; teks: string; opsi: { key: string; teks: string }[] };
type Data = {
  nama: string; kelas: string; judul: string; selesai: boolean;
  serverNow?: number; mulai?: number; durasiMs?: number; toleransiMs?: number; minMs?: number;
  questions?: Q[]; answers?: Record<string, string>;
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
  const [currentIdx, setCurrentIdx] = useState(0);
  const [fontScale, setFontScale] = useState(100);
  const [showSheet, setShowSheet] = useState(false);
  const [filterJenis, setFilterJenis] = useState<"ALL" | "PG" | "ISIAN">("ALL");
  const [showConfirm, setShowConfirm] = useState(false);
  const [now, setNow] = useState(0);
  const [warn, setWarn] = useState<{ n: number; durasi: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState<"" | "ok" | "err">("");
  const touchStartX = useRef<number | null>(null);
  const offset = useRef(0);
  const dirty = useRef(false);
  const ansRef = useRef(ans);
  const sent = useRef(false);
  ansRef.current = ans;

  useEffect(() => {
    fetch("/api/ujian").then(async (r) => {
      if (r.status === 401) return router.replace("/");
      const j: Data = await r.json();
      if (j.selesai) return setD(j);
      offset.current = (j.serverNow || Date.now()) - Date.now();
      const local = JSON.parse(localStorage.getItem("cbt_ans_" + j.mulai) || "{}");
      setAns({ ...local, ...(j.answers || {}) });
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
    try {
      const r = await fetch("/api/jawab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: ansRef.current, kirim }),
      });
      const j = await r.json();
      if (r.ok) { dirty.current = false; setSaving("ok"); } else if (!kirim) setSaving("err");
      return { ok: r.ok, ...j };
    } catch { setSaving("err"); return null; }
  }, [d?.mulai]);

  const selesaiKan = useCallback(() => {
    sessionStorage.removeItem("cbt_loaded");
    if (d?.mulai) localStorage.removeItem("cbt_ans_" + d.mulai);
    router.replace("/selesai");
  }, [d?.mulai, router]);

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
    if (!d?.mulai) return;
    let leftAt: number | null = null;
    const left = () => { if (leftAt === null) leftAt = Date.now(); };
    const back = async () => {
      if (leftAt === null || document.hidden) return;
      const durasi = Math.round((Date.now() - leftAt) / 1000);
      leftAt = null;
      if (durasi < 1) return;
      const r = await fetch("/api/pelanggaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipe: "KELUAR", durasi }),
      });
      const j = await r.json().catch(() => ({}));
      setWarn({ n: j.keluar || 1, durasi });
    };
    const vis = () => (document.hidden ? left() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", left);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", left);
      window.removeEventListener("focus", back);
    };
  }, [d?.mulai]);

  const endMain = d?.mulai ? d.mulai + (d.durasiMs || 0) : 0;
  const endAll = endMain + (d?.toleransiMs || 0);
  const minReach = d?.mulai ? d.mulai + (d.minMs || 0) : 0;
  const inTol = now > endMain;

  useEffect(() => {
    if (!d?.mulai || sent.current || !now) return;
    if (now >= endAll) {
      sent.current = true;
      simpan(true).then(() => selesaiKan());
    }
  }, [now, endAll, d?.mulai, simpan, selesaiKan]);

  useEffect(() => { if (d?.selesai) selesaiKan(); }, [d?.selesai, selesaiKan]);

  const qs = d?.questions || [];
  const totalSoal = qs.length;
  const soal = qs[currentIdx];

  const terjawabCount = useMemo(
    () => qs.filter((q) => (ans[q.id] || "").trim().length > 0).length,
    [ans, qs]
  );
  const progressPercent = totalSoal ? Math.round((terjawabCount / totalSoal) * 100) : 0;

  const goTo = useCallback((i: number) => {
    setCurrentIdx(Math.max(0, Math.min(totalSoal - 1, i)));
    if (dirty.current) simpan();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [totalSoal, simpan]);

  const setAnswer = (id: string, val: string) => {
    dirty.current = true;
    setSaving("");
    setAns((prev) => ({ ...prev, [id]: val }));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 65 && currentIdx < totalSoal - 1) {
      goTo(currentIdx + 1);
    } else if (diff < -65 && currentIdx > 0) {
      goTo(currentIdx - 1);
    }
    touchStartX.current = null;
  };

  if (!d) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-slate-500">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        <p className="text-sm font-semibold">Memuat soal ujian...</p>
      </div>
    );
  }
  if (d.selesai) return null;

  const isLastSoal = currentIdx === totalSoal - 1;
  const canSend = now >= minReach;
  const isTimeCritical = inTol || endMain - now <= 300000;
  const lvl = warn ? (warn.n >= 3 ? 3 : warn.n) : 0;

  async function kirim() {
    const r = await simpan(true);
    if (r?.ok) { sent.current = true; selesaiKan(); }
    else { setShowConfirm(false); setMsg(r?.error || "Gagal mengirim. Periksa koneksi lalu coba lagi."); }
  }

  return (
    <div className="flex min-h-screen flex-col select-none bg-slate-100">
      <Kop judul={false} />

      {/* STICKY MOBILE TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white shadow-sm">
        {/* Progress Track */}
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-teal-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Baris 1: Siswa & Timer */}
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422A12.083 12.083 0 0112 21.5a12.083 12.083 0 01-6.16-10.922L12 14z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight text-slate-900">
                {d.nama}
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {d.kelas} &bull; {d.judul}
                {saving === "ok" && <span className="ml-1.5 text-emerald-600">✓</span>}
                {saving === "err" && <span className="ml-1.5 text-rose-600">!</span>}
              </div>
            </div>
          </div>

          <div
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-xs font-bold ${
              isTimeCritical
                ? "animate-pulse border-rose-200 bg-rose-50 text-rose-600"
                : "border-slate-200 bg-slate-100 text-slate-800"
            }`}
            title={inTol ? "Waktu tambahan" : "Sisa waktu"}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {formatTimer(inTol ? endAll - now : endMain - now)}
          </div>
        </div>

        {/* Baris 2: Nomor Soal, Chip Jenis, Font Control */}
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-3.5 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              Soal
              <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-teal-600 px-1.5 font-bold text-white">
                {soal ? soal.no : "-"}
              </span>
              <span className="text-slate-400">/ {totalSoal}</span>
            </span>
            {soal && (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                {soal.tipe === "PG" ? "PG" : "Isian"}
              </span>
            )}
          </div>

          <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(85, s - 10))}
              className="px-2.5 py-1 text-xs font-bold text-slate-600 active:bg-slate-200"
              title="Perkecil teks"
            >
              A-
            </button>
            <span className="h-3.5 w-px bg-slate-200" />
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(135, s + 10))}
              className="px-2.5 py-1 text-xs font-bold text-slate-600 active:bg-slate-200"
              title="Perbesar teks"
            >
              A+
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT (SWIPEABLE) */}
      <main
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="mx-auto w-full max-w-2xl flex-1 px-3.5 pb-28 pt-4"
      >
        {soal ? (
          <div
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6"
            style={{ fontSize: `${fontScale}%` }}
          >
            {/* Teks Soal */}
            <div className="mb-5 font-medium leading-relaxed text-slate-800">
              <Teks>{soal.teks}</Teks>
            </div>

            {/* Tipe PG */}
            {soal.tipe === "PG" ? (
              <div className="space-y-2.5">
                {soal.opsi.map((opt, i) => {
                  const selected = ans[soal.id] === opt.key;
                  const letter = String.fromCharCode(65 + i);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAnswer(soal.id, opt.key)}
                      className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-left transition active:scale-[0.98] ${
                        selected
                          ? "border-teal-600 bg-teal-50/70 text-teal-950"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          selected
                            ? "bg-teal-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {letter}
                      </span>
                      <Teks className="min-w-0 flex-1 leading-snug">{opt.teks}</Teks>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Tipe Isian / Essai */
              <div className="select-text">
                <textarea
                  rows={5}
                  value={ans[soal.id] || ""}
                  onChange={(e) => setAnswer(soal.id, e.target.value)}
                  placeholder="Tuliskan jawaban uraian Anda di sini..."
                  className="w-full resize-y rounded-xl border-2 border-slate-200 p-3.5 text-slate-800 outline-none focus:border-teal-600"
                />
              </div>
            )}

            {msg && (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{msg}</p>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Soal belum tersedia.
          </div>
        )}

        <p className="mt-3 text-center text-[11px] text-slate-400">
          Geser layar kiri / kanan untuk berpindah soal
        </p>
      </main>

      {/* STICKY THUMB-ZONE BOTTOM DOCK */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-2 px-3.5">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => goTo(currentIdx - 1)}
            className="flex h-11 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 transition active:scale-[0.97] disabled:opacity-40"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSheet(true)}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition active:scale-[0.97]"
          >
            <svg className="h-4 w-4 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
            <span>
              {terjawabCount}/{totalSoal}
            </span>
          </button>

          {!isLastSoal ? (
            <button
              type="button"
              onClick={() => goTo(currentIdx + 1)}
              className="flex h-11 items-center gap-1 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.97]"
            >
              <span>Next</span>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={() => { setMsg(""); setShowConfirm(true); }}
              className="flex h-11 items-center gap-1 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-50"
            >
              <span>{canSend ? "Selesai" : formatTimer(minReach - now)}</span>
              {canSend && (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          )}
        </div>
      </nav>

      {/* NATIVE-STYLE BOTTOM SHEET: DAFTAR SOAL */}
      {showSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setShowSheet(false)}
          />
          <div className="relative flex max-h-[82vh] w-full max-w-md flex-col rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
            {/* Drag Handle */}
            <div className="flex justify-center pb-1 pt-3">
              <div className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Daftar Nomor Soal</h3>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-teal-700">{terjawabCount}</span> dari {totalSoal} soal terjawab
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm text-slate-500"
              >
                ✕
              </button>
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-5 py-2.5">
              {(
                [
                  ["ALL", "Semua"],
                  ["PG", "PG"],
                  ["ISIAN", "Isian"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterJenis(key)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    filterJenis === key
                      ? "bg-teal-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Grid Nomor */}
            <div className="overflow-y-auto p-5">
              <div className="grid grid-cols-5 gap-2.5">
                {qs.map((item, idx) => {
                  if (filterJenis !== "ALL" && item.tipe !== filterJenis) return null;
                  const active = idx === currentIdx;
                  const done = (ans[item.id] || "").trim().length > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        goTo(idx);
                        setShowSheet(false);
                      }}
                      className={`flex h-12 items-center justify-center rounded-xl border text-sm font-bold transition active:scale-95 ${
                        active
                          ? "border-teal-600 bg-teal-600 text-white ring-2 ring-teal-600 ring-offset-2"
                          : done
                          ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {item.no}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-5 border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-teal-600" /> Aktif
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-emerald-400" /> Terjawab
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full border border-slate-300 bg-white" /> Belum
              </span>
            </div>

            {/* Quick Submit in Sheet */}
            <div className="border-t border-slate-100 px-5 py-3">
              <button
                type="button"
                disabled={!canSend}
                onClick={() => { setShowSheet(false); setMsg(""); setShowConfirm(true); }}
                className="h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white disabled:opacity-50"
              >
                {canSend ? "Selesai & Kirim Jawaban" : `Kirim aktif dalam ${formatTimer(minReach - now)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI SELESAI */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setShowConfirm(false)}
          />
          <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Selesaikan Ujian?</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Terjawab <strong>{terjawabCount}</strong> dari <strong>{totalSoal}</strong> soal.
            </p>
            {terjawabCount < totalSoal && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                Masih ada <strong>{totalSoal - terjawabCount} soal</strong> kosong.
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={kirim}
                className="h-11 rounded-xl bg-teal-600 text-sm font-semibold text-white"
              >
                Ya, Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PERINGATAN PELANGGARAN BERTINGKAT */}
      {warn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-sm rounded-3xl p-6 text-center text-white shadow-2xl ${lvl === 1 ? "bg-amber-500" : lvl === 2 ? "bg-red-600" : "animate-pulse bg-red-700"}`}>
            <div className="text-4xl">⚠️</div>
            <h2 className="mt-2 text-lg font-bold">Peringatan ke-{warn.n}</h2>
            <p className="mt-2 text-sm">
              Sistem mendeteksi Anda meninggalkan halaman ujian selama {warn.durasi} detik. Aktivitas ini telah dicatat
              {lvl >= 2 ? ` atas nama ${d.nama} (${d.kelas})` : ""}.
            </p>
            {lvl === 3 && <p className="mt-2 text-sm font-bold">Tindakan ini akan dilaporkan kepada guru/pengawas.</p>}
            <button
              className="mt-4 h-11 w-full rounded-xl bg-white font-semibold text-slate-800 shadow"
              onClick={() => setWarn(null)}
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
