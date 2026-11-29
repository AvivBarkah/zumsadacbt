"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Teks } from "@/components/Teks";

type Q = { id?: string; urutan?: number; tipe: "PG" | "ISIAN"; teks: string; opsi: string[]; kunci: string | null; bobot: number };
type Exam = { id: string; judul: string; tingkat: string; questions: Q[] };
const blank = (tipe: "PG" | "ISIAN"): Q => ({ tipe, teks: "", opsi: ["", "", "", "", ""], kunci: null, bobot: 1 });

export default function EditSoal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [exam, setExam] = useState<Exam | null>(null);
  const [form, setForm] = useState<Q | null>(null);
  const [err, setErr] = useState("");
  const [bulk, setBulk] = useState({ PG: "", ISIAN: "" });
  const load = () => fetch(`/api/admin/exams/${id}`).then((r) => r.json()).then((d) => setExam(d.exam));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!exam) return <p>Memuat…</p>;
  const qs = exam.questions;
  const total = qs.reduce((a, q) => a + Number(q.bobot), 0);
  const nPg = qs.filter((q) => q.tipe === "PG").length;

  async function save() {
    if (!form) return;
    setErr("");
    const r = await fetch(`/api/admin/exams/${id}/questions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json();
    if (!r.ok) return setErr(d.error || "Gagal menyimpan");
    setForm(null); load();
  }
  async function del(qid: string) {
    if (!confirm("Hapus soal ini? Jawaban siswa untuk soal ini juga ikut terhapus.")) return;
    await fetch(`/api/admin/exams/${id}/questions?qid=${qid}`, { method: "DELETE" }); load();
  }
  async function samakan(tipe: "PG" | "ISIAN") {
    const bobot = Number(bulk[tipe]);
    if (!(bobot >= 0) || bulk[tipe] === "") return;
    await fetch(`/api/admin/exams/${id}/questions`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipe, bobot }) });
    load();
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/ujian" className="text-sm text-nu underline">← Kembali</Link>
      <h1 className="text-xl font-bold">{exam.judul}</h1>

      <div className="card flex flex-wrap items-end gap-4">
        <div className="text-sm">
          <div><b>{qs.length}</b> soal ({nPg} PG, {qs.length - nPg} isian)</div>
          <div>Total poin maksimal: <b>{total}</b> → nilai akhir otomatis diskalakan ke 0–100</div>
        </div>
        {(["PG", "ISIAN"] as const).map((t) => (
          <div key={t} className="flex items-end gap-2">
            <div>
              <label className="label">Samakan bobot {t}</label>
              <input type="number" className="input w-24" value={bulk[t]} onChange={(e) => setBulk({ ...bulk, [t]: e.target.value })} />
            </div>
            <button className="btn-ghost" onClick={() => samakan(t)}>Terapkan</button>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button className="btn" onClick={() => setForm(blank("PG"))}>+ Soal Pilihan Ganda</button>
        <button className="btn" onClick={() => setForm(blank("ISIAN"))}>+ Soal Isian/Uraian</button>
      </div>

      {form && (
        <div className="card space-y-3 border-nu">
          <h2 className="font-bold">{form.id ? "Ubah" : "Tambah"} soal {form.tipe === "PG" ? "Pilihan Ganda" : "Isian"}</h2>
          <div>
            <label className="label">Teks soal (boleh tempel teks Arab / ayat langsung; baris Arab otomatis tampil RTL)</label>
            <textarea dir="auto" className="input min-h-32" value={form.teks} onChange={(e) => setForm({ ...form, teks: e.target.value })} />
          </div>
          {form.tipe === "PG" && (
            <div className="space-y-2">
              <label className="label">Opsi jawaban (pilih bulatan untuk kunci)</label>
              {"ABCDE".split("").map((L, i) => (
                <div key={L} className="flex items-center gap-2">
                  <input type="radio" name="kunci" checked={form.kunci === L} onChange={() => setForm({ ...form, kunci: L })} />
                  <span className="w-5 font-bold">{L}</span>
                  <input dir="auto" className="input" value={form.opsi[i] || ""} placeholder={i >= 4 ? "(opsional)" : ""} onChange={(e) => { const o = [...form.opsi]; o[i] = e.target.value; setForm({ ...form, opsi: o }); }} />
                </div>
              ))}
            </div>
          )}
          <div className="w-32">
            <label className="label">Bobot (poin)</label>
            <input type="number" step="0.5" className="input" value={form.bobot} onChange={(e) => setForm({ ...form, bobot: Number(e.target.value) })} />
          </div>
          {form.teks && (
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Pratinjau</div>
              <Teks>{form.teks}</Teks>
            </div>
          )}
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button className="btn" onClick={save}>Simpan Soal</button>
            <button className="btn-ghost" onClick={() => setForm(null)}>Batal</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {qs.map((q, i) => (
          <div key={q.id} className="card">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-bold">No. {i + 1} · {q.tipe === "PG" ? "Pilihan Ganda" : "Isian"} · bobot {q.bobot}</span>
              <span className="flex gap-2">
                <button className="btn-ghost" onClick={() => setForm({ ...q, opsi: [...q.opsi, "", "", "", "", ""].slice(0, 5) })}>Ubah</button>
                <button className="btn-ghost text-red-600" onClick={() => del(q.id!)}>Hapus</button>
              </span>
            </div>
            <Teks>{q.teks}</Teks>
            {q.tipe === "PG" && (
              <ul className="mt-2 space-y-1 text-sm">
                {q.opsi.map((o, k) => o.trim() && (
                  <li key={k} className={`flex gap-2 rounded px-2 py-1 ${q.kunci === "ABCDE"[k] ? "bg-nu-light font-semibold" : ""}`}>
                    <span>{"ABCDE"[k]}.</span><Teks className="flex-1">{o}</Teks>
                    {q.kunci === "ABCDE"[k] && <span className="text-nu">✓ kunci</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {qs.length === 0 && <p className="card text-center text-slate-500">Belum ada soal.</p>}
      </div>
    </div>
  );
}
