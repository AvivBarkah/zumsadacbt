"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import Kop from "@/components/Kop";

type Row = {
  id: string;
  nomorPeserta: string;
  nama: string;
  kelas: string;
  noAbsen: number;
  jurusan: string;
  isManual: boolean;
  sedangMengerjakan: boolean;
  terlambat: boolean;
  durasiMenit: number | null;
  pgPoin: number;
  isianPoin: number;
  maxPoin: number;
  nilai: number;
  belumDikoreksi: number;
  status: "NORMAL" | "PERIKSA" | "CURIGA";
  keluar: number;
  totalDetik: number;
};
type Exam = { id: string; judul: string; tingkat: string };

const statusMeta = {
  NORMAL: { dot: "bg-[#059669]", pill: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]", label: "Normal" },
  PERIKSA: { dot: "bg-[#d97706]", pill: "border-[#fde68a] bg-[#fffbeb] text-[#d97706]", label: "Perlu diperiksa" },
  CURIGA: { dot: "bg-[#e11d48]", pill: "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]", label: "Mencurigakan" },
} as const;

export default function Rekap() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState("");
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [kelas, setKelas] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [belum, setBelum] = useState<{ id: string; nama: string; kelas: string; noAbsen: number }[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/exams")
      .then((r) => r.json())
      .then((d) => {
        setExams(d.exams || []);
        if (d.exams?.[0]) setExamId(d.exams[0].id);
      });
    fetch("/api/admin/siswa?kelas=__none__")
      .then((r) => r.json())
      .then((d) => setKelasList(d.kelas || []));
  }, []);

  const load = async () => {
    if (!examId) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/admin/rekap?examId=${examId}&kelas=${encodeURIComponent(kelas)}`);
      const d = await r.json();
      setRows(d.rows || []);
      setBelum(d.belum || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [examId, kelas]); // eslint-disable-line react-hooks/exhaustive-deps

  const ex = exams.find((exam) => exam.id === examId);
  const kelasOpt = kelasList.filter((item) => !ex || item.startsWith(ex.tingkat + "-") || item === ex.tingkat);
  const working = rows.filter((row) => row.sedangMengerjakan).length;
  const suspicious = rows.filter((row) => row.status === "CURIGA").length;
  const average = rows.length ? rows.reduce((sum, row) => sum + row.nilai, 0) / rows.length : 0;

  const shown = useMemo(
    () =>
      rows.filter((row) => {
        const matchesStatus = !statusFilter || row.status === statusFilter;
        const needle = search.toLowerCase().trim();
        const matchesSearch =
          !needle ||
          row.nama.toLowerCase().includes(needle) ||
          row.nomorPeserta.toLowerCase().includes(needle) ||
          row.kelas.toLowerCase().includes(needle);
        return matchesStatus && matchesSearch;
      }),
    [rows, statusFilter, search]
  );

  const csv = `/api/admin/rekap?format=csv&examId=${examId}&kelas=${encodeURIComponent(kelas)}`;

  return (
    <div className="space-y-5">
      <div className="hidden print:block">
        <Kop judul={false} />
        <h2 className="mt-3 text-center font-bold">
          Rekap Nilai {ex?.judul} {kelas && `- ${kelas}`}
        </h2>
      </div>

      {/* Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Monitoring</p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Rekap Nilai & Pelanggaran
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b]">
            Pemantauan peserta diperbarui otomatis setiap 20 detik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={csv}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
          >
            <Download className="h-4 w-4 text-[#0d9488]" />
            <span>Excel / CSV</span>
          </a>
          <Link
            href={`/admin/lembar-kerja?examId=${examId}&kelas=${encodeURIComponent(kelas)}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
          >
            <FileText className="h-4 w-4 text-[#0d9488]" />
            <span>Lembar Kerja (PDF)</span>
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-[#64748b]" />
            <span>Cetak</span>
          </button>
          {rows.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (
                  !confirm(
                    `Reset SEMUA data pengerjaan (${rows.length} peserta) pada ${ex?.judul}?\n\nSoal dan daftar siswa TIDAK terhapus.`
                  )
                )
                  return;
                await fetch(`/api/admin/rekap?examId=${examId}`, { method: "DELETE" });
                load();
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 text-xs font-bold text-[#e11d48] transition hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              <span>Reset Semua</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="no-print grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Sudah Masuk", value: rows.length, icon: Users, bg: "bg-[#f0fdfa] text-[#0f766e] border-[#ccfbf1]" },
          { label: "Sedang Mengerjakan", value: working, icon: Clock3, bg: "bg-[#fffbeb] text-[#d97706] border-[#fde68a]" },
          { label: "Rata-rata Nilai", value: average.toFixed(1), icon: TrendingUp, bg: "bg-[#ecfdf5] text-[#059669] border-[#a7f3d0]" },
          { label: "Perlu Perhatian", value: suspicious, icon: AlertTriangle, bg: "bg-[#fff1f2] text-[#e11d48] border-[#fecdd3]" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#64748b]">{kpi.label}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-xl border ${kpi.bg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#0f172a]">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="no-print rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="grid gap-2 lg:grid-cols-[minmax(200px,1fr)_160px_170px_minmax(220px,1fr)_auto]">
          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={examId}
            onChange={(event) => {
              setExamId(event.target.value);
              setKelas("");
            }}
          >
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.judul}
              </option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={kelas}
            onChange={(event) => setKelas(event.target.value)}
          >
            <option value="">Semua kelas</option>
            {kelasOpt.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Semua status</option>
            <option value="NORMAL">Normal</option>
            <option value="PERIKSA">Perlu diperiksa</option>
            <option value="CURIGA">Mencurigakan</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, kelas, atau no. peserta..."
              className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 pl-9 pr-3 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={load}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-[#0d9488]" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div
          className="no-print h-1 w-full"
          style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
        />
        <div className="no-print flex items-center justify-between border-b border-[#f1f5f9] px-4 py-3 text-xs">
          <span className="font-bold text-[#0f172a]">{shown.length} peserta ditampilkan</span>
          {belum.length > 0 && (
            <span className="rounded-full bg-[#fffbeb] px-2.5 py-0.5 font-bold text-[#d97706]">
              {belum.length} belum masuk
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-left text-xs">
            <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[10.5px] font-bold uppercase tracking-wider text-[#64748b]">
              <tr>
                <th className="px-4 py-3">Peserta</th>
                <th className="px-3 py-3">Kelas</th>
                <th className="px-3 py-3 text-right">PG</th>
                <th className="px-3 py-3 text-right">Isian</th>
                <th className="px-3 py-3 text-right">Nilai</th>
                <th className="px-3 py-3">Waktu</th>
                <th className="px-3 py-3">Pelanggaran</th>
                <th className="px-3 py-3">Status</th>
                <th className="no-print px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {shown.map((row) => {
                const st = statusMeta[row.status];
                return (
                  <tr key={row.id} className="transition hover:bg-[#f0fdfa]/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-xs font-extrabold text-[#0f766e]">
                          {row.nama
                            .split(" ")
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join("")
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-[#0f172a]">
                            {row.nama}
                            {row.isManual && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">
                                Manual
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748b]">
                            Absen {row.noAbsen} &middot; {row.nomorPeserta}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-[#0f172a]">{row.kelas}</p>
                      <p className="text-[11px] text-[#64748b]">{row.jurusan}</p>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{row.pgPoin}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span className="font-semibold">{row.isianPoin}</span>
                      {row.belumDikoreksi > 0 && (
                        <span className="ml-1 text-[10.5px] font-bold text-[#d97706]">
                          ({row.belumDikoreksi} blm)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="text-base font-extrabold tabular-nums text-[#0f766e]">
                        {row.nilai.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-semibold text-[#0f172a]">
                        {row.sedangMengerjakan ? "Mengerjakan" : `${row.durasiMenit ?? 0} mnt`}
                      </span>
                      {row.terlambat && (
                        <span className="ml-1.5 text-[10.5px] font-bold text-[#e11d48]">
                          (Terlambat)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-[#64748b]">
                      {row.keluar}x keluar{row.totalDetik > 0 ? ` (${row.totalDetik}d)` : ""}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </td>
                    <td className="no-print px-3 py-3 text-right">
                      <Link
                        href={`/admin/rekap/${row.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#e2e8f0] text-[#64748b] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
                        aria-label={`Detail ${row.nama}`}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-[#64748b]">
                    Belum ada peserta yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {belum.length > 0 && (
        <details className="no-print rounded-2xl border border-[#e2e8f0] bg-white px-4 py-3 text-xs shadow-sm">
          <summary className="cursor-pointer font-bold text-[#0f172a]">
            Belum masuk ujian ({belum.length})
          </summary>
          <p className="mt-2.5 leading-relaxed text-[#64748b]">
            {belum.map((item) => `${item.kelas}/${item.noAbsen} ${item.nama}`).join(" · ")}
          </p>
        </details>
      )}
    </div>
  );
}
