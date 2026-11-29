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

const hhmmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

export default function Ujian() {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const [showGrid, setShowGrid] = useState(false);
  const [now, setNow] = useState(0);
  const [warn, setWarn] = useState<{ n: number; durasi: number } | null>(null);
  const [confirm, setConfirm] = useState(false);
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
  const answered = useMemo(
    () => qs.filter((q) => (ans[q.id] || "").trim()).length,
    [ans, qs]
  );

  if (!d) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-slate-500">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        <p className="font-semibold">Memuat soal ujian...</p>
      </div>
    );
  }
  if (d.selesai) return null;

  const q = qs[idx];
  const isLast = idx === qs.length - 1;
  const canSend = now >= minReach;
  const pct = qs.length ? Math.round((answered / qs.length) * 100) : 0;

  async function kirim() {
    const r = await simpan(true);
    if (r?.ok) { sent.current = true; selesaiKan(); }
    else { setConfirm(false); setMsg(r?.error || "Gagal mengirim. Periksa koneksi lalu coba lagi."); }
  }

  const set = (id: string, v: string) => {
    dirty.current = true;
    setSaving("");
    setAns((a) => ({ ...a, [id]: v }));
  };
  const goTo = (i: number) => {
    setIdx(Math.max(0, Math.min(qs.length - 1, i)));
    if (dirty.current) simpan();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const lvl = warn ? (warn.n >= 3 ? 3 : warn.n) : 0;

  return (
    <main className="min-h-screen pb-24">
      <Kop judul={false} />

      <div className="mx-auto max-w-3xl space-y-3 px-3 pt-3 sm:px-4">
        {/* GarudaCBT-style Student Info Card */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-lg font-bold text-teal-700">
              {d.nama.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900 sm:text-base">{d.nama}</div>
              <div className="truncate text-xs text-slate-500">
                {d.kelas} &bull; {d.judul}
              </div>
            </div>
          </div>
          <div className="shrink-0 text-right text-[11px] font-medium text-slate-400">
            {saving === "ok" && <span className="text-teal-600">✓ Tersimpan</span>}
            {saving === "err" && <span className="text-red-600">! Gagal simpan</span>}
          </div>
        </div>

        {/* GarudaCBT-style Main Exam Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          {/* Progress Track */}
          <div className="h-1.5 w-full bg-slate-100">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Exam Header: Soal Badge | A- A+ | Timer Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <span>Soal</span>
                <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-teal-600 px-2 text-sm font-bold text-white">
                  {q ? q.no : "-"}
                </span>
                <span className="text-slate-400">/ {qs.length}</span>
              </div>
              <span className="hidden items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 sm:inline-flex">
                ✓ {answered} terjawab
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Font size controls (A- / A+) */}
              <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(13, f - 2))}
                  className="px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200/70"
                  title="Perkecil teks"
                >
                  A-
                </button>
                <span className="h-4 w-px bg-slate-200" />
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(24, f + 2))}
                  className="px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200/70"
                  title="Perbesar teks"
                >
                  A+
                </button>
              </div>

              {/* Timer Pill */}
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-bold ${
                  inTol
                    ? "bg-red-100 text-red-700"
                    : endMain - now < 300000
                    ? "bg-amber-100 text-amber-800"
                    : "bg-teal-50 text-teal-800"
                }`}
                title="Sisa waktu ujian"
              >
                <span>⏱</span>
                <span>{hhmmss(inTol ? endAll - now : endMain - now)}</span>
              </div>
            </div>
          </div>

          {/* Question & Answers Body */}
          {q ? (
            <div className="select-none p-4 sm:p-6" style={{ fontSize: `${fontSize}px` }}>
              <div className="mb-3 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {q.tipe === "PG" ? "Pilihan Ganda" : "Isian / Uraian"}
              </div>

              <div className="mb-5 text-slate-900">
                <Teks>{q.teks}</Teks>
              </div>

              {q.tipe === "PG" ? (
                <div className="space-y-2.5">
                  {q.opsi.map((o, i) => {
                    const selected = ans[q.id] === o.key;
                    const letter = String.fromCharCode(65 + i);
                    return (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => set(q.id, o.key)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition active:scale-[0.995] ${
                          selected
                            ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                            selected
                              ? "bg-teal-600 text-white"
                              : "border border-slate-300 bg-white text-slate-600"
                          }`}
                        >
                          {letter}
                        </span>
                        <Teks className="min-w-0 flex-1 pt-0.5">{o.teks}</Teks>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  className="input min-h-36 select-text"
                  style={{ fontSize: `${fontSize}px` }}
                  placeholder="Tulis jawaban Anda di sini..."
                  value={ans[q.id] || ""}
                  onChange={(e) => set(q.id, e.target.value)}
                />
              )}
            </div>
          ) : (
            <p className="p-8 text-center text-slate-500">Soal belum tersedia.</p>
          )}
        </div>

        {msg && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{msg}</p>}
      </div>

      {/* GarudaCBT-style Sticky Thumb-Zone Bottom Dock */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => goTo(idx - 1)}
            className="btn-ghost px-3 sm:px-4"
          >
            <span>‹</span>
            <span className="hidden sm:inline">Sebelumnya</span>
            <span className="sm:hidden">Prev</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid(true)}
            className="btn-ghost border-teal-200 bg-teal-50/60 px-3.5 text-teal-800 hover:bg-teal-100/70"
          >
            <span>⊞</span>
            <span>Daftar Soal</span>
            <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
              {answered}/{qs.length}
            </span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => goTo(idx + 1)}
              className="btn px-4"
            >
              <span className="hidden sm:inline">Berikutnya</span>
              <span className="sm:hidden">Next</span>
              <span>›</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={() => { setMsg(""); setConfirm(true); }}
              className="btn bg-emerald-600 px-4 hover:bg-emerald-700"
            >
              {canSend ? "Selesai ✓" : hhmmss(minReach - now)}
            </button>
          )}
        </div>
      </div>

      {/* Daftar Nomor Soal Modal (Sheet) */}
      {showGrid && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Daftar Nomor Soal</h2>
                <p className="text-xs text-slate-500">
                  {answered} dari {qs.length} soal terjawab
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto p-4">
              <div className="grid grid-cols-5 gap-2.5">
                {qs.map((item, i) => {
                  const isCurr = i === idx;
                  const isDone = !!(ans[item.id] || "").trim();
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => { goTo(i); setShowGrid(false); }}
                      className={`flex h-11 items-center justify-center rounded-xl text-sm font-bold transition ${
                        isCurr
                          ? "border-2 border-teal-600 bg-teal-50 text-teal-800 ring-2 ring-teal-600/20"
                          : isDone
                          ? "bg-teal-600 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {item.no}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border-2 border-teal-600 bg-teal-50" /> Aktif
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-teal-600" /> Terjawab
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-slate-300 bg-slate-100" /> Belum
              </span>
            </div>

            <div className="flex gap-2 border-t border-slate-100 p-3">
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="btn-ghost flex-1"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={!canSend}
                onClick={() => { setShowGrid(false); setMsg(""); setConfirm(true); }}
                className="btn flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                {canSend ? "Kirim Jawaban" : `Kirim (${hhmmss(minReach - now)})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Peringatan Pelanggaran Bertingkat */}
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

      {/* Konfirmasi Kirim Jawaban */}
      {confirm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-sm space-y-3">
            <h2 className="text-lg font-bold">Selesaikan Ujian?</h2>
            <p className="text-sm text-slate-600">
              Terjawab <b>{answered}</b> dari <b>{qs.length}</b> soal.
              {answered < qs.length && (
                <span className="font-semibold text-red-600">
                  {" "}Masih ada {qs.length - answered} soal belum dijawab.
                </span>
              )}
              <br />
              Setelah dikirim, jawaban tidak dapat diubah lagi.
            </p>
            <div className="flex gap-2 pt-1">
              <button className="btn-ghost flex-1" onClick={() => setConfirm(false)}>Periksa Lagi</button>
              <button className="btn flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={kirim}>Ya, Kirim</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
