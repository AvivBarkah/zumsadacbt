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
type FontSize = "sm" | "base" | "lg";

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export default function Ujian() {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fontSize, setFontSize] = useState<FontSize>("base");
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [now, setNow] = useState(0);
  const [warn, setWarn] = useState<{ n: number; durasi: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState<"" | "ok" | "err">("");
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
      const localFlag = JSON.parse(localStorage.getItem("cbt_flag_" + j.mulai) || "{}");
      setAns({ ...local, ...(j.answers || {}) });
      setFlagged(localFlag);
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
    if (d?.mulai) {
      localStorage.removeItem("cbt_ans_" + d.mulai);
      localStorage.removeItem("cbt_flag_" + d.mulai);
    }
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
    if (d?.mulai) localStorage.setItem("cbt_flag_" + d.mulai, JSON.stringify(flagged));
  }, [flagged, d?.mulai]);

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
  const currentQuestion = qs[currentIndex];
  const totalQuestions = qs.length;

  const setAnswer = useCallback((id: string, v: string) => {
    dirty.current = true;
    setSaving("");
    setAns((a) => ({ ...a, [id]: v }));
  }, []);

  const toggleFlag = useCallback((id: string) => {
    setFlagged((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const goTo = useCallback((i: number) => {
    setCurrentIndex(Math.max(0, Math.min(totalQuestions - 1, i)));
    if (dirty.current) simpan();
  }, [totalQuestions, simpan]);

  // Keyboard navigation (ArrowLeft, ArrowRight, A-E untuk PG)
  useEffect(() => {
    if (!currentQuestion || showConfirmModal || warn) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      if (e.key === "ArrowRight" && currentIndex < totalQuestions - 1) {
        goTo(currentIndex + 1);
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        goTo(currentIndex - 1);
      } else if (currentQuestion.tipe === "PG") {
        const idx = "ABCDE".indexOf(e.key.toUpperCase());
        if (idx >= 0 && currentQuestion.opsi[idx]) {
          setAnswer(currentQuestion.id, currentQuestion.opsi[idx].key);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, totalQuestions, currentQuestion, showConfirmModal, warn, goTo, setAnswer]);

  const answeredCount = useMemo(
    () => qs.filter((q) => (ans[q.id] || "").trim()).length,
    [ans, qs]
  );
  const flaggedCount = useMemo(
    () => qs.filter((q) => flagged[q.id]).length,
    [flagged, qs]
  );
  const progressPercent = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  if (!d) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-8 text-slate-500">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        <p className="font-semibold">Memuat soal ujian...</p>
      </div>
    );
  }
  if (d.selesai) return null;

  const canSend = now >= minReach;
  const isTimeCritical = inTol || endMain - now < 300000;
  const fontSizeClass = fontSize === "sm" ? "text-sm" : fontSize === "lg" ? "text-lg" : "text-base";
  const lvl = warn ? (warn.n >= 3 ? 3 : warn.n) : 0;

  async function kirim() {
    const r = await simpan(true);
    if (r?.ok) { sent.current = true; selesaiKan(); }
    else { setShowConfirmModal(false); setMsg(r?.error || "Gagal mengirim. Periksa koneksi lalu coba lagi."); }
  }

  const QuestionNavigator = (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Navigasi Soal</h2>
          <span className="text-xs font-medium text-slate-500">
            {answeredCount}/{totalQuestions} Dijawab
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-teal-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-5 gap-2.5">
          {qs.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = Boolean((ans[q.id] || "").trim());
            const isFlagged = Boolean(flagged[q.id]);

            let btnStyle = "bg-white border-slate-200 text-slate-700 hover:bg-slate-50";
            if (isFlagged) {
              btnStyle = "bg-amber-400 border-amber-500 text-amber-950 font-bold";
            } else if (isAnswered) {
              btnStyle = "bg-emerald-500 border-emerald-600 text-white font-semibold";
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  goTo(idx);
                  setIsNavOpen(false);
                }}
                className={`flex h-10 cursor-pointer items-center justify-center rounded-lg border text-sm transition ${btnStyle} ${
                  isCurrent ? "ring-2 ring-teal-600 ring-offset-2" : ""
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Legenda */}
        <div className="mt-6 space-y-2 border-t border-slate-100 pt-5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 rounded bg-emerald-500" />
            <span>Sudah Dijawab ({answeredCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 rounded bg-amber-400" />
            <span>Ragu-ragu ({flaggedCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 rounded border border-slate-300 bg-white" />
            <span>Belum Dijawab ({totalQuestions - answeredCount})</span>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 p-5">
        <button
          type="button"
          disabled={!canSend}
          onClick={() => { setIsNavOpen(false); setMsg(""); setShowConfirmModal(true); }}
          className="w-full cursor-pointer rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {canSend ? "Selesai & Kumpulkan" : `Tunggu ${formatTime(minReach - now)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <Kop judul={false} />

      {/* TOP NAVBAR */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
            CBT
          </div>
          <div className="truncate">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">{d.judul}</h1>
            <p className="truncate text-xs text-slate-500">
              {d.kelas} &bull; {d.nama}
              {saving === "ok" && <span className="ml-2 text-emerald-600">✓ Tersimpan</span>}
              {saving === "err" && <span className="ml-2 text-rose-600">! Gagal simpan</span>}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Timer */}
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
              isTimeCritical
                ? "animate-pulse border-rose-200 bg-rose-50 text-rose-600"
                : "border-slate-200 bg-slate-100 text-slate-800"
            }`}
            title={inTol ? "Waktu tambahan" : "Sisa waktu"}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {formatTime(inTol ? endAll - now : endMain - now)}
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setIsNavOpen(true)}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-label="Buka Navigasi Soal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* BODY LAYOUT */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 lg:flex-row lg:p-6">
        {/* AREA SOAL (KIRI) */}
        <main className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {currentQuestion ? (
            <>
              {/* Header Soal */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-teal-600 px-3 py-1 text-xs font-bold text-white">
                    Soal No. {currentIndex + 1}
                  </span>
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {currentQuestion.tipe === "PG" ? "Pilihan Ganda" : "Isian / Uraian"}
                  </span>
                </div>

                {/* Pengatur Ukuran Font */}
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  {(["sm", "base", "lg"] as FontSize[]).map((size, i) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setFontSize(size)}
                      className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium transition ${
                        fontSize === size
                          ? "bg-slate-800 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {i === 0 ? "A-" : i === 1 ? "A" : "A+"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Konten Pertanyaan & Pilihan */}
              <div className={`flex-1 select-none p-5 sm:p-8 ${fontSizeClass}`}>
                <div className="mb-8 font-medium leading-relaxed text-slate-800">
                  <Teks>{currentQuestion.teks}</Teks>
                </div>

                {currentQuestion.tipe === "PG" ? (
                  <div className="space-y-3">
                    {currentQuestion.opsi.map((opt, i) => {
                      const isSelected = ans[currentQuestion.id] === opt.key;
                      const label = String.fromCharCode(65 + i);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setAnswer(currentQuestion.id, opt.key)}
                          className={`flex w-full cursor-pointer items-center gap-4 rounded-xl border-2 p-4 text-left transition ${
                            isSelected
                              ? "border-teal-600 bg-teal-50/70 text-teal-950"
                              : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition ${
                              isSelected
                                ? "bg-teal-600 text-white"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {label}
                          </span>
                          <Teks className="min-w-0 flex-1 leading-snug">{opt.teks}</Teks>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    className={`input min-h-40 select-text ${fontSizeClass}`}
                    placeholder="Tulis jawaban Anda di sini..."
                    value={ans[currentQuestion.id] || ""}
                    onChange={(e) => setAnswer(currentQuestion.id, e.target.value)}
                  />
                )}

                {msg && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{msg}</p>}
              </div>

              {/* Footer Navigasi Soal */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:px-5">
                <button
                  type="button"
                  onClick={() => goTo(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
                >
                  ← Sebelumnya
                </button>

                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition sm:px-4 ${
                    flagged[currentQuestion.id]
                      ? "border-amber-500 bg-amber-400 text-amber-950"
                      : "border-amber-300 bg-white text-amber-700 hover:bg-amber-50"
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-current" />
                  {flagged[currentQuestion.id] ? "Ditandai Ragu" : "Ragu-ragu"}
                </button>

                {currentIndex < totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={() => goTo(currentIndex + 1)}
                    className="cursor-pointer rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 sm:px-5"
                  >
                    Selanjutnya →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canSend}
                    onClick={() => { setMsg(""); setShowConfirmModal(true); }}
                    className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                  >
                    {canSend ? "Selesai Ujian ✓" : `Tunggu ${formatTime(minReach - now)}`}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="p-8 text-center text-slate-500">Soal belum tersedia.</p>
          )}
        </main>

        {/* SIDEBAR DESKTOP (KANAN) */}
        <aside className="sticky top-20 hidden w-80 shrink-0 self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
          {QuestionNavigator}
        </aside>
      </div>

      {/* MOBILE DRAWER NAVIGASI */}
      {isNavOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setIsNavOpen(false)}
          />
          <div className="relative flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-4">
              <span className="font-bold text-slate-800">Daftar Soal</span>
              <button
                type="button"
                onClick={() => setIsNavOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{QuestionNavigator}</div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI SELESAI */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setShowConfirmModal(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Akhiri Ujian Sekarang?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Pastikan semua jawaban sudah diperiksa. Anda tidak dapat mengubah jawaban setelah ujian dikumpulkan.
            </p>

            {(answeredCount < totalQuestions || flaggedCount > 0) && (
              <div className="mt-4 space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                {answeredCount < totalQuestions && (
                  <p>• Masih ada <strong>{totalQuestions - answeredCount} soal</strong> yang belum dijawab.</p>
                )}
                {flaggedCount > 0 && (
                  <p>• Masih ada <strong>{flaggedCount} soal</strong> yang ditandai ragu-ragu.</p>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Kembali Mengerjakan
              </button>
              <button
                type="button"
                onClick={kirim}
                className="cursor-pointer rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Ya, Kumpulkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PERINGATAN PELANGGARAN BERTINGKAT */}
      {warn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-md rounded-2xl p-6 text-center text-white shadow-2xl ${lvl === 1 ? "bg-amber-500" : lvl === 2 ? "bg-red-600" : "animate-pulse bg-red-700"}`}>
            <div className="text-4xl">⚠️</div>
            <h2 className="mt-2 text-xl font-bold">Peringatan ke-{warn.n}</h2>
            <p className="mt-2 text-sm sm:text-base">
              Sistem mendeteksi Anda meninggalkan halaman ujian selama {warn.durasi} detik. Aktivitas ini telah dicatat
              {lvl >= 2 ? ` atas nama ${d.nama} (${d.kelas})` : ""}.
            </p>
            {lvl === 3 && <p className="mt-2 font-bold">Tindakan ini akan dilaporkan kepada guru/pengawas.</p>}
            <button
              className="mt-4 rounded-xl bg-white px-5 py-2.5 font-semibold text-slate-800 shadow"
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
