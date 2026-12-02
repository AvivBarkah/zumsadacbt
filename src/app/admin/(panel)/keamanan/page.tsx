"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle, ShieldCheck } from "lucide-react";

const ANTI_CHEAT_OPTIONS = [
  {
    key: "KELUAR",
    label: "Pindah Tab / Aplikasi",
    desc: "Catat peringatan saat siswa berpindah tab atau keluar dari aplikasi ujian.",
  },
  {
    key: "SPLIT_SCREEN",
    label: "Layar Terbagi (Split Screen)",
    desc: "Deteksi jika ukuran layar diperkecil untuk membuka aplikasi lain berdampingan.",
  },
  {
    key: "KELUAR_FULLSCREEN",
    label: "Mode Layar Penuh",
    desc: "Mewajibkan layar penuh saat ujian dan memperingatkan jika keluar fullscreen.",
  },
  {
    key: "COPY_PASTE",
    label: "Blokir Salin / Tempel",
    desc: "Mencegah aksi copy, cut, paste, dan klik kanan pada halaman soal.",
  },
  {
    key: "TOMBOL_BACK",
    label: "Blokir Tombol Kembali",
    desc: "Menahan tombol Back browser/HP agar siswa tidak keluar dari soal.",
  },
  {
    key: "KUNCI_PERANGKAT",
    label: "Kunci Perangkat (Device Lock)",
    desc: "Kunci 1 identitas pada 1 perangkat. Matikan jika memakai Exambro yang me-reset sesi saat keluar (masuk ulang tetap tercatat di log pelanggaran).",
  },
  {
    key: "WAJIB_EXAMBRO",
    label: "Wajib Aplikasi Exambro",
    desc: "Blokir browser biasa (Chrome/Safari) dan hanya izinkan akses dari User-Agent Exambro/Riyo yang ditentukan di bawah.",
  },
] as const;

const RIYO_PRESET = ["KELUAR", "COPY_PASTE", "TOMBOL_BACK"] as const;

export default function KeamananUjianPage() {
  const [antiCheat, setAntiCheat] = useState<string[]>([]);
  const [exambroUa, setExambroUa] = useState("wv, exambro, riyo");
  const [currentUa, setCurrentUa] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (typeof navigator !== "undefined") setCurrentUa(navigator.userAgent);
    fetch("/api/admin/keamanan")
      .then((r) => r.json())
      .then((d) => {
        setAntiCheat(d.antiCheat || []);
        if (d.exambroUa) setExambroUa(d.exambroUa);
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveAntiCheat(next: string[], nextUa = exambroUa) {
    setErr("");
    setSaving(true);
    const prev = antiCheat;
    setAntiCheat(next);
    const r = await fetch("/api/admin/keamanan", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ antiCheat: next, exambroUa: nextUa }),
    });
    setSaving(false);
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setAntiCheat(prev);
      setErr(d.error || "Gagal menyimpan pengaturan keamanan");
      return;
    }
    setSaved("Pengaturan anti-cheat global tersimpan");
    window.setTimeout(() => setSaved(""), 2000);
  }

  const allKeys = ANTI_CHEAT_OPTIONS.map((o) => o.key);
  const allOn = allKeys.every((k) => antiCheat.includes(k));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#0f172a] dark:text-white sm:text-2xl">
          Keamanan Ujian (Anti-Cheat)
        </h1>
        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400 sm:text-sm">
          Pengaturan global untuk mengaktifkan atau menonaktifkan pengawasan anti-cheat di seluruh ujian.
        </p>
      </div>

      {err && (
        <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-4 py-3 text-xs font-bold text-[#e11d48]">
          {err}
        </div>
      )}

      {saved && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669] shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saved}</span>
        </div>
      )}

      {loading ? (
        <div className="grid min-h-52 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b] dark:border-slate-800 dark:bg-slate-900">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : (
        <article className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
          <div className="h-1.5 w-full bg-[#0d9488]" />

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] px-4 py-3.5 dark:border-slate-800 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300">
                SEMUA UJIAN
              </span>
              <h2 className="text-base font-bold text-[#0f172a] dark:text-white">
                Pengawasan Anti-Cheat Global
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {antiCheat.length} / {ANTI_CHEAT_OPTIONS.length} aktif
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAntiCheat([...RIYO_PRESET])}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition disabled:opacity-60 ${
                  RIYO_PRESET.every((k) => antiCheat.includes(k)) &&
                  antiCheat.length === RIYO_PRESET.length
                    ? "border-[#0d9488] bg-[#0d9488] text-white"
                    : "border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e] hover:bg-teal-100 dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Preset Riyo Exambro</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveAntiCheat(allOn ? [] : [...allKeys])}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 text-xs font-semibold text-[#334155] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span>{allOn ? "Matikan Semua" : "Aktifkan Semua"}</span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {ANTI_CHEAT_OPTIONS.map((opt) => {
              const active = antiCheat.includes(opt.key);
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const next = active
                      ? antiCheat.filter((k) => k !== opt.key)
                      : [...antiCheat, opt.key];
                    saveAntiCheat(next);
                  }}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition disabled:opacity-70 ${
                    active
                      ? "border-[#0d9488]/60 bg-[#f0fdfa] dark:border-teal-500/40 dark:bg-teal-950/30"
                      : "border-[#e2e8f0] bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        active
                          ? "text-[#0f766e] dark:text-teal-300"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#0d9488] text-white"
                          : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                      }`}
                    >
                      {active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#64748b] dark:text-slate-400">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Pengaturan Kata Kunci User-Agent Exambro */}
          <div className="border-t border-[#f1f5f9] bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                  Kata Kunci User-Agent Exambro yang Diizinkan (Pisahkan dengan koma)
                </label>
                <p className="mt-0.5 text-[11px] text-[#64748b] dark:text-slate-400">
                  Berlaku saat <b>Wajib Aplikasi Exambro</b> aktif. Default: <code>wv, exambro, riyo</code> (cocokkan untuk testing di Chrome dengan menambah misal <code>chrome</code> sementara).
                </p>
                <input
                  value={exambroUa}
                  onChange={(e) => setExambroUa(e.target.value)}
                  placeholder="wv, exambro, riyo"
                  className="mt-2 h-10 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAntiCheat(antiCheat, exambroUa)}
                className="h-10 shrink-0 rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] disabled:opacity-60"
              >
                Simpan User-Agent
              </button>
            </div>
            {currentUa && (
              <p className="mt-2.5 break-all rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[10.5px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <span className="font-sans font-bold text-slate-500">User-Agent perangkat ini: </span>
                {currentUa}
              </p>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
