"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Unlock,
  XCircle,
} from "lucide-react";
import { Teks } from "@/components/Teks";

type D = {
  student: { nama: string; ruangKelas: string; noAbsen: number; jurusan: string; isManual: boolean };
  nomorPeserta: string;
  mulai: string;
  selesai: string | null;
  ip: string | null;
  hasDeviceLock: boolean;
  hasil: { pgPoin: number; isianPoin: number; maxPoin: number; nilai: number };
  pelanggaran: { status: "NORMAL" | "PERIKSA" | "CURIGA"; keluar: number; totalDetik: number };
  violations: { id: string; tipe: string; detail: string | null; createdAt: string }[];
  soal: {
    id: string;
    urutan: number;
    tipe: string;
    teks: string;
    opsi: string[];
    kunci: string | null;
    bobot: number;
    jawaban: string;
    skor: number | null;
  }[];
};

const jam = (s: string) => new Date(s).toLocaleTimeString("id-ID");

const statusMeta = {
  NORMAL: { pill: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]", label: "Normal" },
  PERIKSA: { pill: "border-[#fde68a] bg-[#fffbeb] text-[#d97706]", label: "Perlu diperiksa" },
  CURIGA: { pill: "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]", label: "Mencurigakan" },
} as const;

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [d, setD] = useState<D | null>(null);
  const [loadError, setLoadError] = useState("");
  const [resetting, setResetting] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockMsg, setUnlockMsg] = useState("");

  useEffect(() => {
    setLoadError("");
    fetch(`/api/admin/submission/${id}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          setLoadError(j.error || "Gagal memuat detail peserta.");
          return;
        }
        setD(j);
      })
      .catch(() => setLoadError("Tidak dapat terhubung ke server."));
  }, [id]);

  if (loadError) {
    return (
      <div className="rounded-2xl border border-[#fecdd3] bg-white p-6 text-center shadow-sm">
        <p className="text-base font-bold text-[#e11d48]">Gagal Memuat Detail</p>
        <p className="mt-1 text-sm text-[#64748b]">{loadError}</p>
        <Link
          href="/admin/rekap"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f766e]"
        >
          Kembali ke Rekap
        </Link>
      </div>
    );
  }
  if (!d) {
    return (
      <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  async function lepasKunci() {
    if (!confirm("Lepas kunci perangkat siswa ini? Jawaban & waktu siswa tetap aman, dan siswa bisa login lagi dari perangkatnya.")) return;
    setUnlocking(true);
    setUnlockMsg("");
    const r = await fetch(`/api/admin/submission/${id}`, { method: "PATCH" });
    setUnlocking(false);
    if (r.ok) {
      setUnlockMsg("Kunci perangkat berhasil dilepas (jawaban tetap aman).");
      const fresh = await fetch(`/api/admin/submission/${id}`).then((res) => res.json());
      setD(fresh);
    }
  }

  async function bukaUlangSesi() {
    if (!confirm("Buka ulang sesi siswa ini tanpa menghapus jawaban? Siswa dapat melanjutkan ujian kembali.")) return;
    setUnlocking(true);
    setUnlockMsg("");
    const r = await fetch(`/api/admin/submission/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "REOPEN" }),
    });
    setUnlocking(false);
    if (r.ok) {
      setUnlockMsg("Sesi dibuka ulang (seluruh jawaban tetap aman).");
      const fresh = await fetch(`/api/admin/submission/${id}`).then((res) => res.json());
      setD(fresh);
    }
  }

  async function reset() {
    if (!confirm("Reset sesi siswa ini dari nol? PERINGATAN: Semua jawaban & log akan dihapus permanen.")) return;
    setResetting(true);
    await fetch(`/api/admin/submission/${id}`, { method: "DELETE" });
    router.replace("/admin/rekap");
  }

  const inisial = d.student.nama
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/rekap"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] transition hover:text-[#0f766e]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Rekap
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {d.hasDeviceLock && (
            <button
              type="button"
              disabled={unlocking || resetting}
              onClick={lepasKunci}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100 disabled:opacity-50"
            >
              <Unlock className="h-3.5 w-3.5" /> {unlocking ? "Melepas..." : "Lepas Kunci Perangkat"}
            </button>
          )}
          <button
            type="button"
            disabled={resetting || unlocking}
            onClick={bukaUlangSesi}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {unlocking ? "Memproses..." : "Buka Ulang (Jawaban Aman)"}
          </button>
          <button
            type="button"
            disabled={resetting || unlocking}
            onClick={reset}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 text-xs font-bold text-[#e11d48] transition hover:bg-rose-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {resetting ? "Mereset..." : "Reset dari Nol"}
          </button>
        </div>
      </div>

      {unlockMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{unlockMsg}</span>
        </div>
      )}

      {/* Kartu Identitas & Nilai */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="h-1.5 w-full bg-[#0d9488]" />
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_auto]">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0d9488] text-sm font-extrabold text-white shadow-sm">
              {inisial}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-[#0f172a]">
                  {d.student.nama}
                </h1>
                {d.student.isManual && (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Daftar Manual
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#64748b]">
                <span className="rounded-md bg-[#f0fdfa] px-2 py-0.5 font-bold text-[#0f766e] ring-1 ring-[#ccfbf1]">
                  {d.student.ruangKelas}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                  Absen {d.student.noAbsen}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                  {d.student.jurusan}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-800">
                  {d.nomorPeserta}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#64748b]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5 text-[#0d9488]" />
                  Mulai {jam(d.mulai)} &middot; Selesai {d.selesai ? jam(d.selesai) : "Belum selesai"}
                </span>
                {d.ip && <span className="font-mono text-[11px] text-slate-400">IP {d.ip}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-6 rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] px-5 py-3.5 lg:flex-col lg:items-end lg:justify-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">
              Nilai Akhir
            </span>
            <div className="text-right">
              <div className="text-3xl font-extrabold tabular-nums leading-none text-[#0d9488]">
                {d.hasil.nilai.toFixed(1)}
              </div>
              <div className="mt-1 text-[11px] font-semibold tabular-nums text-[#64748b]">
                PG {d.hasil.pgPoin} + Isian {d.hasil.isianPoin} / {d.hasil.maxPoin}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Log Pelanggaran */}
      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] pb-3">
          <div className="flex items-center gap-2">
            {d.pelanggaran.status === "NORMAL" ? (
              <ShieldCheck className="h-5 w-5 text-[#059669]" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-[#d97706]" />
            )}
            <h2 className="text-sm font-bold text-[#0f172a]">Log Aktivitas & Pelanggaran</h2>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold tabular-nums text-[#64748b]">
              {d.pelanggaran.keluar}x keluar &middot; {d.pelanggaran.totalDetik} detik
            </span>
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta[d.pelanggaran.status].pill}`}
            >
              {statusMeta[d.pelanggaran.status].label}
            </span>
          </div>
        </div>

        {d.violations.length === 0 ? (
          <p className="mt-3 text-xs text-[#64748b]">Tidak ada pelanggaran tercatat selama ujian.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {d.violations.map((v) => (
              <li
                key={v.id}
                className="flex items-center gap-3 rounded-xl border border-[#f1f5f9] bg-[#f8fafc] px-3 py-2 text-xs"
              >
                <span className="shrink-0 rounded-md border border-[#e2e8f0] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#0f172a]">
                  {jam(v.createdAt)}
                </span>
                <span className="font-medium text-slate-700">{v.detail || v.tipe}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Rincian Jawaban */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
          Rincian Jawaban ({d.soal.length} Soal)
        </h2>
        {d.soal.map((q, i) => {
          const isCorrect = q.tipe === "PG" && q.jawaban === q.kunci;
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] pb-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-[#0d9488] px-1.5 font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="rounded-full bg-[#f0fdfa] px-2.5 py-0.5 font-semibold text-[#0f766e]">
                    {q.tipe === "PG" ? "Pilihan Ganda" : "Isian"}
                  </span>
                  <span className="font-semibold text-[#64748b]">Bobot {q.bobot}</span>
                </div>

                {q.tipe === "PG" ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      isCorrect
                        ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]"
                        : "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]"
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Benar ({q.jawaban})
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" /> Jawab: {q.jawaban || "Kosong"} &middot; Kunci: {q.kunci}
                      </>
                    )}
                  </span>
                ) : (
                  <span className="rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-0.5 text-[11px] font-bold text-[#0f766e]">
                    Skor: {q.skor ?? "Belum dikoreksi"} / {q.bobot}
                  </span>
                )}
              </div>

              <div className="text-sm text-[#0f172a]">
                <Teks>{q.teks}</Teks>
              </div>

              {q.tipe !== "PG" && (
                <div className="mt-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 text-sm">
                  <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-[#64748b]">
                    Jawaban Siswa
                  </p>
                  {q.jawaban.trim() ? (
                    <Teks>{q.jawaban}</Teks>
                  ) : (
                    <span className="italic text-slate-400">(tidak dijawab)</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
