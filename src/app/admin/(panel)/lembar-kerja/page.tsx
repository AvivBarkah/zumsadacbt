"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, LoaderCircle, Printer } from "lucide-react";
import Kop from "@/components/Kop";
import { Teks } from "@/components/Teks";

type Exam = { id: string; judul: string; tingkat: string };
type Question = {
  id: string;
  urutan: number;
  tipe: "PG" | "ISIAN";
  teks: string;
  kunci: string | null;
  bobot: number;
};
type Item = {
  id: string;
  nomorPeserta: string;
  mulai: string;
  selesai: string | null;
  student: { nama: string; ruangKelas: string; noAbsen: number; jurusan: string };
  hasil: { pgPoin: number; isianPoin: number; maxPoin: number; nilai: number };
  pelanggaran: { status: "NORMAL" | "PERIKSA" | "CURIGA"; keluar: number; totalDetik: number };
  answers: { questionId: string; jawaban: string; skor: number | null }[];
};

const statusLabel = {
  NORMAL: "Normal",
  PERIKSA: "Perlu Diperiksa",
  CURIGA: "Mencurigakan",
} as const;

export default function LembarKerjaPage() {
  const sp = useSearchParams();
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState(sp.get("examId") || "");
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string[]>(() =>
    (sp.get("kelas") || "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
  );
  const [showSoalIsian, setShowSoalIsian] = useState(true);
  const [loading, setLoading] = useState(false);
  const [printOnlyKelas, setPrintOnlyKelas] = useState<string | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    fetch("/api/admin/exams")
      .then((r) => r.json())
      .then((d) => {
        const list = d.exams || [];
        setExams(list);
        if (!examId && list[0]) setExamId(list[0].id);
      });
    fetch("/api/admin/siswa?kelas=__none__")
      .then((r) => r.json())
      .then((d) => setKelasList(d.kelas || []));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const kelasQuery = selectedKelas.join(",");

  useEffect(() => {
    if (!examId) return;
    setLoading(true);
    fetch(`/api/admin/lembar-kerja?examId=${examId}&kelas=${encodeURIComponent(kelasQuery)}`)
      .then((r) => r.json())
      .then((d) => {
        setExam(d.exam || null);
        setQuestions(d.questions || []);
        setItems(d.items || []);
      })
      .finally(() => setLoading(false));
  }, [examId, kelasQuery]);

  function toggleKelas(k: string) {
    setSelectedKelas((prev) =>
      prev.includes(k) ? prev.filter((item) => item !== k) : [...prev, k]
    );
  }

  const activeExam = exams.find((e) => e.id === examId) || exam;
  const kelasOpt = kelasList.filter(
    (k) => !activeExam || k.startsWith(activeExam.tingkat + "-") || k === activeExam.tingkat
  );

  const pgQuestions = questions.filter((q) => q.tipe === "PG");
  const isianQuestions = questions.filter((q) => q.tipe === "ISIAN");
  const distinctKelas = Array.from(new Set(items.map((item) => item.student.ruangKelas)));

  function cetakPdf(onlyKelas: string | null = null) {
    if (items.length === 0) return;
    const prevTitle = document.title;
    const base = (activeExam?.judul || "Lembar-Kerja").replace(/[\\/:*?"<>|]+/g, "-");
    const suffix = onlyKelas
      ? onlyKelas
      : selectedKelas.length > 0
      ? selectedKelas.join("-")
      : "Semua-Kelas";
    document.title = `${base}-${suffix}`;
    setPrintOnlyKelas(onlyKelas);

    const restore = () => {
      document.title = prevTitle;
      setPrintOnlyKelas(null);
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.setTimeout(() => window.print(), 50);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar (tidak ikut tercetak) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/admin/rekap"
              className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] hover:text-[#0f766e]"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Rekap
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0f172a]">
              Cetak / PDF Lembar Kerja Siswa
            </h1>
            <p className="mt-0.5 text-sm text-[#64748b]">
              Pilih kelas lalu klik <b>Cetak / Simpan PDF</b> (1 siswa per halaman).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => cetakPdf(null)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-[0_4px_12px_rgba(13,148,136,0.3)] transition active:scale-[0.99] disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
            >
              <Printer className="h-4 w-4" />
              <span>Cetak / Simpan PDF ({items.length} Siswa)</span>
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-[#e2e8f0] bg-white p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488]"
              value={examId}
              onChange={(e) => {
                setExamId(e.target.value);
                setSelectedKelas([]);
              }}
            >
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.judul}
                </option>
              ))}
            </select>

            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] px-3 text-xs font-bold text-[#0f172a] hover:bg-[#f0fdfa]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#0d9488]"
                checked={showSoalIsian}
                onChange={(e) => setShowSoalIsian(e.target.checked)}
              />
              Sertakan teks soal isian
            </label>
          </div>

          {/* Multi-pilih kelas untuk cetak / simpan PDF */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              Pilih Kelas:
            </span>
            <button
              type="button"
              onClick={() => setSelectedKelas([])}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                selectedKelas.length === 0
                  ? "border-[#0d9488] bg-[#0d9488] text-white shadow-xs"
                  : "border-[#e2e8f0] bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Semua Kelas
            </button>
            {kelasOpt.map((k) => {
              const active = selectedKelas.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleKelas(k)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-1 ring-[#0d9488]/30"
                      : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {k}
                </button>
              );
            })}
          </div>

          {distinctKelas.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                Simpan PDF Terpisah:
              </span>
              {distinctKelas.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => cetakPdf(k)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-1 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100"
                >
                  <Printer className="h-3 w-3" />
                  <span>PDF {k}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-12 text-center text-sm text-[#64748b]">
          <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          Belum ada peserta yang mengerjakan pada filter ini.
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {items.map((item, idx) => {
            const ansMap = new Map(item.answers.map((a) => [a.questionId, a]));
            return (
              <section
                key={item.id}
                className={`rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm print:break-after-page print:rounded-none print:border-0 print:p-0 print:shadow-none ${
                  printOnlyKelas && item.student.ruangKelas !== printOnlyKelas ? "no-print" : ""
                }`}
                style={{ pageBreakAfter: idx < items.length - 1 ? "always" : "auto" }}
              >
                {/* Kop Sekolah */}
                <Kop judul={false} />

                <div className="mt-2 border-y border-slate-300 py-1.5 text-center">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    LEMBAR HASIL PEKERJAAN PESERTA — ASAS GANJIL 2026/2027
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600">{activeExam?.judul}</p>
                </div>

                {/* Identitas & Nilai Ringkas */}
                <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 rounded-lg border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Nama Peserta</span>
                    <span className="font-bold text-slate-900">{item.student.nama}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">No. Peserta</span>
                    <span className="font-mono font-bold text-slate-900">{item.nomorPeserta}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Kelas / Absen</span>
                    <span className="font-bold text-slate-900">
                      {item.student.ruangKelas} / {String(item.student.noAbsen).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Jurusan</span>
                    <span className="font-bold text-slate-900">{item.student.jurusan}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Status Pengawasan</span>
                    <span className="font-bold text-slate-900">
                      {statusLabel[item.pelanggaran.status]} ({item.pelanggaran.keluar}x keluar)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Nilai Akhir</span>
                    <span className="font-extrabold text-[#0f766e]">
                      {item.hasil.nilai.toFixed(1)} (PG {item.hasil.pgPoin} + Isian {item.hasil.isianPoin})
                    </span>
                  </div>
                </div>

                {/* A. Pilihan Ganda (Grid Padat 4 Kolom) */}
                {pgQuestions.length > 0 && (
                  <div className="mt-3.5">
                    <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-800">
                      A. Jawaban Pilihan Ganda
                    </h3>
                    <div className="grid grid-cols-4 gap-1.5 text-[11px] sm:grid-cols-5">
                      {pgQuestions.map((q, qIdx) => {
                        const a = ansMap.get(q.id)?.jawaban || "-";
                        const ok = a === q.kunci;
                        return (
                          <div
                            key={q.id}
                            className={`flex items-center justify-between rounded border px-2 py-1 ${
                              ok
                                ? "border-emerald-300 bg-emerald-50/70"
                                : "border-rose-300 bg-rose-50/70"
                            }`}
                          >
                            <span className="font-bold text-slate-600">{qIdx + 1}.</span>
                            <span className="font-mono font-bold text-slate-900">
                              {a} {ok ? "✓" : `(${q.kunci})`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* B. Jawaban Isian / Uraian */}
                {isianQuestions.length > 0 && (
                  <div className="mt-4">
                    <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-800">
                      B. Jawaban Isian / Uraian
                    </h3>
                    <div className="space-y-2.5">
                      {isianQuestions.map((q, qIdx) => {
                        const ans = ansMap.get(q.id);
                        return (
                          <div
                            key={q.id}
                            className="rounded-lg border border-slate-300 p-2.5 text-xs"
                          >
                            <div className="mb-1 flex items-center justify-between border-b border-slate-200 pb-1">
                              <span className="font-bold text-slate-800">
                                Isian No. {qIdx + 1}
                              </span>
                              <span className="font-bold text-slate-700">
                                Skor: {ans?.skor ?? "_____"} / {q.bobot}
                              </span>
                            </div>

                            {showSoalIsian && (
                              <div className="mb-1.5 text-[11px] text-slate-600">
                                <Teks>{q.teks}</Teks>
                              </div>
                            )}

                            <div className="rounded border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-xs text-slate-900">
                              {ans?.jawaban?.trim() ? (
                                <Teks>{ans.jawaban}</Teks>
                              ) : (
                                <span className="italic text-slate-400">(tidak dijawab)</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
