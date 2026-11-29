"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Exam = {
  id: string; judul: string; tingkat: string; durasiMenit: number; toleransiMenit: number; minMenit: number;
  acakSoal: boolean; acakOpsi: boolean; isActive: boolean; _count: { questions: number; submissions: number };
};

export default function UjianList() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [saved, setSaved] = useState("");
  const load = () => fetch("/api/admin/exams").then((r) => r.json()).then((d) => setExams(d.exams || []));
  useEffect(() => { load(); }, []);

  async function patch(id: string, data: Partial<Exam>) {
    await fetch(`/api/admin/exams/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    setSaved("Tersimpan"); setTimeout(() => setSaved(""), 1500); load();
  }
  const upd = (id: string, k: keyof Exam, v: unknown) => setExams((e) => e.map((x) => (x.id === id ? { ...x, [k]: v } : x)));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Ujian & Pengaturan {saved && <span className="ml-2 text-sm font-normal text-nu">{saved}</span>}</h1>
      {exams.map((e) => (
        <div key={e.id} className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <input className="input text-lg font-bold" value={e.judul} onChange={(x) => upd(e.id, "judul", x.target.value)} onBlur={() => patch(e.id, { judul: e.judul })} />
              <p className="mt-1 text-sm text-slate-500">Kelas {e.tingkat} · {e._count.questions} soal · {e._count.submissions} peserta sudah masuk</p>
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" className="h-5 w-5" checked={e.isActive} onChange={(x) => patch(e.id, { isActive: x.target.checked })} />
              <span className={e.isActive ? "text-nu" : "text-slate-500"}>{e.isActive ? "AKTIF (siswa bisa masuk)" : "Nonaktif"}</span>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([["durasiMenit", "Durasi (menit)"], ["toleransiMenit", "Toleransi (menit)"], ["minMenit", "Minimal mengerjakan (menit)"]] as const).map(([k, l]) => (
              <div key={k}>
                <label className="label">{l}</label>
                <input type="number" className="input" value={e[k]} onChange={(x) => upd(e.id, k, x.target.value)} onBlur={() => patch(e.id, { [k]: Number(e[k]) })} />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={e.acakSoal} onChange={(x) => patch(e.id, { acakSoal: x.target.checked })} /> Acak urutan soal</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={e.acakOpsi} onChange={(x) => patch(e.id, { acakOpsi: x.target.checked })} /> Acak opsi pilihan ganda</label>
          </div>
          <Link href={`/admin/ujian/${e.id}`} className="btn">Kelola Soal →</Link>
        </div>
      ))}
    </div>
  );
}
