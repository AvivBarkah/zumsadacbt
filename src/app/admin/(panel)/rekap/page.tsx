"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Kop from "@/components/Kop";

type Row = {
  id: string; nomorPeserta: string; nama: string; kelas: string; noAbsen: number; jurusan: string; isManual: boolean;
  sedangMengerjakan: boolean; terlambat: boolean; durasiMenit: number | null;
  pgPoin: number; isianPoin: number; maxPoin: number; nilai: number; belumDikoreksi: number;
  status: "NORMAL" | "PERIKSA" | "CURIGA"; keluar: number; totalDetik: number;
};
type Exam = { id: string; judul: string; tingkat: string };

const badge = { NORMAL: ["🟢", "Normal"], PERIKSA: ["🟡", "Perlu diperiksa"], CURIGA: ["🔴", "Mencurigakan"] } as const;

export default function Rekap() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState("");
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [kelas, setKelas] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [belum, setBelum] = useState<{ id: string; nama: string; kelas: string; noAbsen: number }[]>([]);
  const [fs, setFs] = useState("");

  useEffect(() => {
    fetch("/api/admin/exams").then((r) => r.json()).then((d) => { setExams(d.exams || []); if (d.exams?.[0]) setExamId(d.exams[0].id); });
    fetch("/api/admin/siswa?kelas=__none__").then((r) => r.json()).then((d) => setKelasList((d.kelas || []).filter((k: string) => /^XI/.test(k))));
  }, []);
  const load = () => {
    if (!examId) return;
    fetch(`/api/admin/rekap?examId=${examId}&kelas=${encodeURIComponent(kelas)}`).then((r) => r.json()).then((d) => { setRows(d.rows || []); setBelum(d.belum || []); });
  };
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [examId, kelas]); // eslint-disable-line react-hooks/exhaustive-deps

  const ex = exams.find((e) => e.id === examId);
  const kelasOpt = kelasList.filter((k) => !ex || k.startsWith(ex.tingkat + "-"));
  const shown = rows.filter((r) => !fs || r.status === fs);
  const csv = `/api/admin/rekap?format=csv&examId=${examId}&kelas=${encodeURIComponent(kelas)}`;

  return (
    <div className="space-y-4">
      <div className="hidden print:block"><Kop judul={false} /><h2 className="mt-2 text-center font-bold">Rekap Nilai {ex?.judul} {kelas && `– ${kelas}`}</h2></div>
      <h1 className="no-print text-xl font-bold">Rekap Nilai & Pelanggaran</h1>
      <div className="no-print flex flex-wrap items-center gap-3">
        <select className="input w-auto" value={examId} onChange={(e) => { setExamId(e.target.value); setKelas(""); }}>
          {exams.map((e) => <option key={e.id} value={e.id}>{e.judul}</option>)}
        </select>
        <select className="input w-auto" value={kelas} onChange={(e) => setKelas(e.target.value)}>
          <option value="">Semua kelas</option>{kelasOpt.map((k) => <option key={k}>{k}</option>)}
        </select>
        <select className="input w-auto" value={fs} onChange={(e) => setFs(e.target.value)}>
          <option value="">Semua status</option><option value="CURIGA">🔴 Mencurigakan</option><option value="PERIKSA">🟡 Perlu diperiksa</option><option value="NORMAL">🟢 Normal</option>
        </select>
        <a className="btn" href={csv}>Unduh CSV/Excel</a>
        <button className="btn-ghost" onClick={() => window.print()}>Cetak</button>
        {rows.length > 0 && (
          <button
            className="btn-ghost border-red-300 text-red-600 hover:bg-red-50"
            onClick={async () => {
              if (!confirm(`Reset SEMUA data pengerjaan (${rows.length} peserta) pada ${ex?.judul}?\n\nSoal dan daftar siswa TIDAK terhapus.`)) return;
              await fetch(`/api/admin/rekap?examId=${examId}`, { method: "DELETE" });
              load();
            }}
          >
            Reset Semua Peserta
          </button>
        )}
        <span className="text-sm text-slate-500">{rows.length} sudah masuk · {rows.filter((r) => r.sedangMengerjakan).length} sedang mengerjakan · {belum.length} belum masuk</span>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>{["Kelas", "Abs", "Nama", "No. Peserta", "PG", "Isian", "Nilai", "Waktu", "Keluar", "Status", ""].map((h) => <th key={h} className="whitespace-nowrap p-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2">{r.kelas}</td><td className="p-2">{r.noAbsen}</td>
                <td className="p-2">{r.nama} {r.isManual && <span className="rounded bg-amber-100 px-1 text-xs text-amber-800">manual</span>}</td>
                <td className="p-2">{r.nomorPeserta}</td>
                <td className="p-2">{r.pgPoin}</td>
                <td className="p-2">{r.isianPoin}{r.belumDikoreksi > 0 && <span className="ml-1 text-xs text-amber-700">({r.belumDikoreksi} blm)</span>}</td>
                <td className="p-2 font-bold">{r.nilai.toFixed(1)}</td>
                <td className="whitespace-nowrap p-2">{r.sedangMengerjakan ? "⏳ mengerjakan" : `${r.durasiMenit}′`}{r.terlambat && <span className="ml-1 text-xs text-red-600">terlambat</span>}</td>
                <td className="p-2">{r.keluar}x{r.totalDetik ? ` (${r.totalDetik}s)` : ""}</td>
                <td className="whitespace-nowrap p-2">{badge[r.status][0]} {badge[r.status][1]}</td>
                <td className="no-print p-2"><Link className="text-nu underline" href={`/admin/rekap/${r.id}`}>Detail</Link></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={11} className="p-6 text-center text-slate-500">Belum ada data.</td></tr>}
          </tbody>
        </table>
      </div>

      {belum.length > 0 && (
        <details className="card no-print">
          <summary className="cursor-pointer font-semibold">Belum masuk ujian ({belum.length})</summary>
          <p className="mt-2 text-sm text-slate-600">{belum.map((b) => `${b.kelas}/${b.noAbsen} ${b.nama}`).join(" · ")}</p>
        </details>
      )}
    </div>
  );
}
