"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Printer, RefreshCw, Search, Users, Clock3, AlertTriangle, ChevronRight } from "lucide-react";
import Kop from "@/components/Kop";

type Row = {
  id: string; nomorPeserta: string; nama: string; kelas: string; noAbsen: number; jurusan: string; isManual: boolean;
  sedangMengerjakan: boolean; terlambat: boolean; durasiMenit: number | null;
  pgPoin: number; isianPoin: number; maxPoin: number; nilai: number; belumDikoreksi: number;
  status: "NORMAL" | "PERIKSA" | "CURIGA"; keluar: number; totalDetik: number;
};
type Exam = { id: string; judul: string; tingkat: string };

const statusStyle = {
  NORMAL: "border-emerald-200 bg-emerald-50 text-emerald-700",
  PERIKSA: "border-amber-200 bg-amber-50 text-amber-700",
  CURIGA: "border-red-200 bg-red-50 text-red-700",
} as const;
const statusLabel = { NORMAL: "Normal", PERIKSA: "Perlu diperiksa", CURIGA: "Mencurigakan" } as const;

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
    fetch("/api/admin/exams").then((r) => r.json()).then((d) => {
      setExams(d.exams || []);
      if (d.exams?.[0]) setExamId(d.exams[0].id);
    });
    fetch("/api/admin/siswa?kelas=__none__").then((r) => r.json()).then((d) => setKelasList(d.kelas || []));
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

  useEffect(() => { load(); const timer = setInterval(load, 20000); return () => clearInterval(timer); }, [examId, kelas]); // eslint-disable-line react-hooks/exhaustive-deps

  const ex = exams.find((exam) => exam.id === examId);
  const kelasOpt = kelasList.filter((item) => !ex || item.startsWith(ex.tingkat + "-") || item === ex.tingkat);
  const working = rows.filter((row) => row.sedangMengerjakan).length;
  const suspicious = rows.filter((row) => row.status === "CURIGA").length;
  const average = rows.length ? rows.reduce((sum, row) => sum + row.nilai, 0) / rows.length : 0;

  const shown = useMemo(() => rows.filter((row) => {
    const matchesStatus = !statusFilter || row.status === statusFilter;
    const needle = search.toLowerCase().trim();
    const matchesSearch = !needle || row.nama.toLowerCase().includes(needle) || row.nomorPeserta.toLowerCase().includes(needle) || row.kelas.toLowerCase().includes(needle);
    return matchesStatus && matchesSearch;
  }), [rows, statusFilter, search]);

  const csv = `/api/admin/rekap?format=csv&examId=${examId}&kelas=${encodeURIComponent(kelas)}`;

  return (
    <div className="space-y-5">
      <div className="hidden print:block"><Kop judul={false} /><h2 className="mt-3 text-center font-bold">Rekap Nilai {ex?.judul} {kelas && `- ${kelas}`}</h2></div>

      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Monitoring</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">Rekap Nilai & Pelanggaran</h1><p className="mt-1 text-sm text-slate-500">Pemantauan peserta diperbarui otomatis setiap 20 detik.</p></div>
        <div className="flex gap-2"><a href={csv} className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 hover:border-teal-200 hover:text-teal-800"><Download className="h-4 w-4" /> Excel / CSV</a><button type="button" onClick={() => window.print()} className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" /> Cetak</button></div>
      </div>

      <div className="no-print grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-500">Sudah masuk</p><Users className="h-4 w-4 text-teal-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{rows.length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-500">Sedang mengerjakan</p><Clock3 className="h-4 w-4 text-teal-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{working}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-500">Rata-rata nilai</p><RefreshCw className={`h-4 w-4 text-teal-700 ${loading ? "animate-spin" : ""}`} /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{average.toFixed(1)}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-500">Perlu perhatian</p><AlertTriangle className="h-4 w-4 text-red-600" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{suspicious}</p></div>
      </div>

      <div className="no-print rounded-xl border border-slate-200 bg-white p-3">
        <div className="grid gap-2 lg:grid-cols-[minmax(220px,1fr)_180px_180px_minmax(220px,1fr)_auto]">
          <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 outline-none focus:border-teal-600" value={examId} onChange={(event) => { setExamId(event.target.value); setKelas(""); }}>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.judul}</option>)}</select>
          <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 outline-none focus:border-teal-600" value={kelas} onChange={(event) => setKelas(event.target.value)}><option value="">Semua kelas</option>{kelasOpt.map((item) => <option key={item}>{item}</option>)}</select>
          <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 outline-none focus:border-teal-600" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Semua status</option><option value="NORMAL">Normal</option><option value="PERIKSA">Perlu diperiksa</option><option value="CURIGA">Mencurigakan</option></select>
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau nomor peserta" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white" /></div>
          <button type="button" onClick={load} className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-extrabold text-slate-600 hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Segarkan</button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="no-print flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="text-xs font-bold text-slate-600">{shown.length} peserta ditampilkan</p>{belum.length > 0 && <p className="text-xs font-semibold text-amber-700">{belum.length} belum masuk</p>}</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-[10.5px] uppercase text-slate-500"><tr><th className="px-4 py-3">Peserta</th><th className="px-3 py-3">Kelas</th><th className="px-3 py-3">PG</th><th className="px-3 py-3">Isian</th><th className="px-3 py-3">Nilai</th><th className="px-3 py-3">Waktu</th><th className="px-3 py-3">Pelanggaran</th><th className="px-3 py-3">Status</th><th className="no-print px-3 py-3"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((row) => (
                <tr key={row.id} className="text-xs text-slate-700 hover:bg-slate-50/70">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-xs font-extrabold text-teal-800">{row.nama.split(" ").slice(0,2).map((word) => word[0]).join("").toUpperCase()}</div><div><p className="font-extrabold text-slate-900">{row.nama} {row.isManual && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] text-amber-800">Manual</span>}</p><p className="mt-0.5 text-[10.5px] text-slate-400">Absen {row.noAbsen} · {row.nomorPeserta}</p></div></div></td>
                  <td className="px-3 py-3"><p className="font-bold">{row.kelas}</p><p className="mt-0.5 text-[10.5px] text-slate-400">{row.jurusan}</p></td>
                  <td className="px-3 py-3 font-semibold">{row.pgPoin}</td>
                  <td className="px-3 py-3"><span className="font-semibold">{row.isianPoin}</span>{row.belumDikoreksi > 0 && <span className="ml-1 text-[10.5px] text-amber-700">{row.belumDikoreksi} belum</span>}</td>
                  <td className="px-3 py-3"><span className="text-base font-extrabold text-slate-950">{row.nilai.toFixed(1)}</span></td>
                  <td className="px-3 py-3"><p className="font-semibold">{row.sedangMengerjakan ? "Sedang mengerjakan" : `${row.durasiMenit || 0} menit`}</p>{row.terlambat && <p className="mt-0.5 text-[10.5px] font-bold text-red-600">Melewati batas</p>}</td>
                  <td className="px-3 py-3">{row.keluar}x keluar{row.totalDetik > 0 && ` · ${row.totalDetik} detik`}</td>
                  <td className="px-3 py-3"><span className={`inline-flex rounded-full border px-2 py-1 text-[10.5px] font-bold ${statusStyle[row.status]}`}>{statusLabel[row.status]}</span></td>
                  <td className="no-print px-3 py-3"><Link href={`/admin/rekap/${row.id}`} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800" aria-label={`Buka detail ${row.nama}`}><ChevronRight className="h-4 w-4" /></Link></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-sm text-slate-500">Belum ada peserta yang cocok dengan filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {belum.length > 0 && <details className="no-print rounded-xl border border-slate-200 bg-white px-4 py-3"><summary className="cursor-pointer text-xs font-extrabold text-slate-700">Belum masuk ujian ({belum.length})</summary><p className="mt-3 text-xs leading-6 text-slate-500">{belum.map((item) => `${item.kelas}/${item.noAbsen} ${item.nama}`).join(" · ")}</p></details>}
    </div>
  );
}
