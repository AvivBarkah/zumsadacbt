"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Teks } from "@/components/Teks";
import RichTextEditor from "@/components/RichTextEditor";

type Q = { id?: string; urutan?: number; tipe: "PG" | "ISIAN"; teks: string; opsi: string[]; kunci: string | null; bobot: number };
type Exam = { id: string; judul: string; tingkat: string; questions: Q[] };
const blank = (tipe: "PG" | "ISIAN"): Q => ({ tipe, teks: "", opsi: ["", "", "", "", ""], kunci: null, bobot: 1 });

export default function EditSoal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [exam, setExam] = useState<Exam | null>(null);
  const [form, setForm] = useState<Q | null>(null);
  const [err, setErr] = useState("");
  const [bulk, setBulk] = useState({ PG: "", ISIAN: "" });
  const [optionModes, setOptionModes] = useState<Record<number, "auto" | "ar" | "ltr">>({});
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
      <Link href="/admin/ujian" className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 hover:text-teal-900"><ArrowLeft className="h-4 w-4" /> Kembali ke daftar ujian</Link>
      <div className="flex flex-col gap-1"><p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Editor soal</p><h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{exam.judul}</h1></div>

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
        <div className="overflow-hidden rounded-xl border border-teal-200 bg-white shadow-[0_8px_24px_rgba(15,118,110,.08)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div><p className="text-[10.5px] font-bold uppercase text-teal-700">{form.id ? "Edit soal" : "Soal baru"}</p><h2 className="mt-0.5 text-sm font-extrabold text-slate-950">{form.tipe === "PG" ? "Pilihan Ganda" : "Isian / Uraian"}</h2></div>
            <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => setForm(null)} aria-label="Tutup editor">×</button>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4 border-b border-slate-100 p-4 lg:border-b-0 lg:border-r">
              <div>
                <div className="mb-2 flex items-end justify-between gap-3"><label className="text-xs font-extrabold text-slate-700">Teks soal</label><span className="text-[10.5px] text-slate-400">Arab / Latin / Rumus</span></div>
                <RichTextEditor value={form.teks} onChange={(teks) => setForm({ ...form, teks })} placeholder="Tulis soal di sini..." />
              </div>

              {form.tipe === "PG" && (
                <div>
                  <div className="mb-2 flex items-center justify-between"><label className="text-xs font-extrabold text-slate-700">Opsi jawaban</label><span className="text-[10.5px] text-slate-400">Pilih radio sebagai kunci</span></div>
                  <div className="space-y-2">
                    {"ABCDE".split("").map((letter, index) => (
                      <div key={letter} className="grid grid-cols-[32px_minmax(0,1fr)_76px] items-center gap-2">
                        <label className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-slate-50" title="Tetapkan sebagai kunci">
                          <input type="radio" name="kunci" checked={form.kunci === letter} onChange={() => setForm({ ...form, kunci: letter })} className="h-4 w-4 accent-teal-700" />
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-xs font-extrabold text-slate-500">{letter}</span>
                          <input
                            dir={optionModes[index] === "ar" ? "rtl" : optionModes[index] === "ltr" ? "ltr" : "auto"}
                            lang={optionModes[index] === "ar" ? "ar" : "id"}
                            className={`h-9 w-full rounded-lg border border-slate-200 px-9 text-sm font-semibold text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10 ${optionModes[index] === "ar" ? "font-quran text-[18px] leading-8" : ""}`}
                            value={form.opsi[index] || ""}
                            placeholder={index >= 4 ? "Opsi opsional" : "Tulis opsi jawaban"}
                            onChange={(event) => { const options = [...form.opsi]; options[index] = event.target.value; setForm({ ...form, opsi: options }); }}
                          />
                        </div>
                        <select aria-label={`Arah opsi ${letter}`} value={optionModes[index] || "auto"} onChange={(event) => setOptionModes((modes) => ({ ...modes, [index]: event.target.value as "auto" | "ar" | "ltr" }))} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10.5px] font-bold text-slate-600 outline-none">
                          <option value="auto">Auto</option><option value="ar">Arab</option><option value="ltr">Latin</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="space-y-4 bg-slate-50/60 p-4">
              <div><label className="text-xs font-extrabold text-slate-700">Bobot poin</label><input type="number" step="0.5" min="0" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-extrabold text-slate-900 outline-none focus:border-teal-600" value={form.bobot} onChange={(event) => setForm({ ...form, bobot: Number(event.target.value) })} /></div>
              {form.teks && <div><p className="mb-2 text-xs font-extrabold text-slate-700">Pratinjau siswa</p><div className="min-h-36 rounded-lg border border-slate-200 bg-white p-3"><Teks>{form.teks}</Teks></div></div>}
              {err && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{err}</p>}
              <div className="grid grid-cols-2 gap-2"><button type="button" className="h-10 rounded-lg border border-slate-200 bg-white text-xs font-extrabold text-slate-700 hover:bg-slate-50" onClick={() => setForm(null)}>Batal</button><button type="button" className="h-10 rounded-lg bg-teal-700 text-xs font-extrabold text-white hover:bg-teal-800" onClick={save}>Simpan Soal</button></div>
            </aside>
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
