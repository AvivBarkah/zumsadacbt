"use client";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Teks } from "@/components/Teks";

type D = {
  student: { nama: string; ruangKelas: string; noAbsen: number; jurusan: string; isManual: boolean };
  nomorPeserta: string; mulai: string; selesai: string | null; ip: string | null;
  hasil: { pgPoin: number; isianPoin: number; maxPoin: number; nilai: number };
  pelanggaran: { status: string; keluar: number; totalDetik: number };
  violations: { id: string; tipe: string; detail: string | null; createdAt: string }[];
  soal: { id: string; urutan: number; tipe: string; teks: string; opsi: string[]; kunci: string | null; bobot: number; jawaban: string; skor: number | null }[];
};
const jam = (s: string) => new Date(s).toLocaleTimeString("id-ID");

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [d, setD] = useState<D | null>(null);
  useEffect(() => { fetch(`/api/admin/submission/${id}`).then((r) => r.json()).then(setD); }, [id]);
  if (!d) return <p>Memuat…</p>;

  async function reset() {
    if (!confirm("Reset sesi siswa ini? Semua jawaban & log dihapus, siswa bisa mulai ujian dari awal.")) return;
    await fetch(`/api/admin/submission/${id}`, { method: "DELETE" });
    router.replace("/admin/rekap");
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/rekap" className="text-sm text-nu underline">← Kembali ke rekap</Link>
      <div className="card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">{d.student.nama}</h1>
          <p className="text-sm text-slate-600">{d.student.ruangKelas} · Abs {d.student.noAbsen} · {d.student.jurusan} · No. Peserta <b>{d.nomorPeserta}</b>{d.student.isManual && " · (daftar manual)"}</p>
          <p className="text-sm text-slate-600">Mulai {jam(d.mulai)} · Selesai {d.selesai ? jam(d.selesai) : "—"} · IP {d.ip}</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-nu">{d.hasil.nilai.toFixed(1)}</div>
          <div className="text-sm text-slate-500">PG {d.hasil.pgPoin} + Isian {d.hasil.isianPoin} dari {d.hasil.maxPoin}</div>
          <button className="btn-ghost mt-2 text-red-600" onClick={reset}>Reset sesi</button>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 font-bold">Log Pelanggaran ({d.pelanggaran.status}) — keluar halaman {d.pelanggaran.keluar}x, total {d.pelanggaran.totalDetik} detik</h2>
        {d.violations.length === 0 ? <p className="text-sm text-slate-500">Tidak ada pelanggaran tercatat. 🟢</p> : (
          <ul className="space-y-1 text-sm">
            {d.violations.map((v) => <li key={v.id}><span className="font-mono text-slate-500">{jam(v.createdAt)}</span> — {v.detail || v.tipe}</li>)}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        {d.soal.map((q, i) => (
          <div key={q.id} className="card">
            <div className="mb-1 text-sm font-bold">No. {i + 1} · {q.tipe} · bobot {q.bobot}</div>
            <Teks>{q.teks}</Teks>
            {q.tipe === "PG" ? (
              <p className="mt-2 text-sm">
                Jawaban siswa: <b className={q.jawaban === q.kunci ? "text-nu" : "text-red-600"}>{q.jawaban || "(kosong)"}</b> · Kunci: <b>{q.kunci}</b> {q.jawaban === q.kunci ? "✓" : "✗"}
              </p>
            ) : (
              <div className="mt-2 rounded bg-slate-50 p-3 text-sm">
                <Teks>{q.jawaban || "(kosong)"}</Teks>
                <p className="mt-1 text-xs text-slate-500">Skor: {q.skor ?? "belum dikoreksi"}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
