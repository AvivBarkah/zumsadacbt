"use client";
import { useEffect, useState } from "react";
import { Teks } from "@/components/Teks";

type Exam = { id: string; judul: string; tingkat: string };
type Soal = { id: string; urutan: number; tipe: string; teks: string; bobot: number };
type Item = { submissionId: string; nama: string; kelas: string; noAbsen: number; jawaban: string; skor: number | null };

export default function Koreksi() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState("");
  const [soalList, setSoalList] = useState<Soal[]>([]);
  const [qid, setQid] = useState("");
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [kelas, setKelas] = useState("");
  const [data, setData] = useState<{ soal: { teks: string; bobot: number }; items: Item[] } | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [state, setState] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/admin/exams").then((r) => r.json()).then((d) => { setExams(d.exams || []); if (d.exams?.[0]) setExamId(d.exams[0].id); });
    fetch("/api/admin/siswa?kelas=__none__").then((r) => r.json()).then((d) => setKelasList((d.kelas || []).filter((k: string) => /^XI/.test(k))));
  }, []);
  useEffect(() => {
    if (!examId) return;
    fetch(`/api/admin/exams/${examId}`).then((r) => r.json()).then((d) => {
      const isian = (d.exam?.questions || []).filter((q: Soal) => q.tipe === "ISIAN");
      setSoalList(isian); setQid(isian[0]?.id || ""); setKelas("");
    });
  }, [examId]);
  useEffect(() => {
    if (!qid) return setData(null);
    fetch(`/api/admin/koreksi?questionId=${qid}&kelas=${encodeURIComponent(kelas)}`).then((r) => r.json()).then((d) => {
      setData(d);
      setVals(Object.fromEntries((d.items || []).map((i: Item) => [i.submissionId, i.skor == null ? "" : String(i.skor)])));
      setState({});
    });
  }, [qid, kelas]);

  async function simpan(sid: string) {
    const r = await fetch("/api/admin/koreksi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId: qid, submissionId: sid, skor: vals[sid] ?? "" }) });
    const d = await r.json();
    setState((s) => ({ ...s, [sid]: r.ok ? "✓" : d.error }));
  }
  const ex = exams.find((e) => e.id === examId);
  const kelasOpt = kelasList.filter((k) => !ex || k.startsWith(ex.tingkat + "-"));
  const done = data?.items.filter((i) => vals[i.submissionId] !== "").length || 0;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Koreksi Isian / Uraian</h1>
      <div className="flex flex-wrap gap-3">
        <select className="input w-auto" value={examId} onChange={(e) => setExamId(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.judul}</option>)}</select>
        <select className="input w-auto" value={kelas} onChange={(e) => setKelas(e.target.value)}><option value="">Semua kelas</option>{kelasOpt.map((k) => <option key={k}>{k}</option>)}</select>
        <select className="input w-auto" value={qid} onChange={(e) => setQid(e.target.value)}>
          {soalList.map((s, i) => <option key={s.id} value={s.id}>Isian {i + 1}</option>)}
        </select>
      </div>
      {soalList.length === 0 && <p className="card text-slate-500">Belum ada soal isian pada ujian ini.</p>}
      {data && (
        <>
          <div className="card">
            <Teks>{data.soal.teks}</Teks>
            <p className="mt-2 text-sm text-slate-500">Skor 0 – {data.soal.bobot} · Terkoreksi {done}/{data.items.length}</p>
          </div>
          <div className="space-y-2">
            {data.items.map((i) => (
              <div key={i.submissionId} className="card flex flex-col gap-3 md:flex-row">
                <div className="md:w-48 md:shrink-0">
                  <div className="font-semibold">{i.nama}</div>
                  <div className="text-xs text-slate-500">{i.kelas} · Abs {i.noAbsen}</div>
                </div>
                <div className="min-w-0 flex-1 rounded bg-slate-50 p-3 text-sm">{i.jawaban.trim() ? <Teks>{i.jawaban}</Teks> : <span className="text-slate-400">(kosong)</span>}</div>
                <div className="flex items-center gap-2 md:w-40">
                  <input type="number" step="0.5" min={0} max={data.soal.bobot} className="input w-20" value={vals[i.submissionId] ?? ""} onChange={(e) => setVals({ ...vals, [i.submissionId]: e.target.value })} onBlur={() => simpan(i.submissionId)} />
                  <span className="text-xs text-slate-500">/ {data.soal.bobot}</span>
                  <span className={`text-xs ${state[i.submissionId] === "✓" ? "text-nu" : "text-red-600"}`}>{state[i.submissionId]}</span>
                </div>
              </div>
            ))}
            {data.items.length === 0 && <p className="card text-slate-500">Belum ada jawaban.</p>}
          </div>
        </>
      )}
    </div>
  );
}
