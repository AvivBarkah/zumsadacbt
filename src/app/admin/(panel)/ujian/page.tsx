"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronRight, Clock3, FileQuestion, LoaderCircle, Plus, Users } from "lucide-react";

type Exam = {
  id: string;
  judul: string;
  tingkat: string;
  durasiMenit: number;
  toleransiMenit: number;
  minMenit: number;
  acakSoal: boolean;
  acakOpsi: boolean;
  isActive: boolean;
  mulaiAt: string | null;
  selesaiAt: string | null;
  _count: { questions: number; submissions: number };
};

function toLocalInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function UjianList() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [scheduleDraft, setScheduleDraft] = useState<Record<string, { mulaiAt: string; selesaiAt: string }>>({});

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/exams");
      const d = await r.json();
      const nextExams = d.exams || [];
      setExams(nextExams);
      setScheduleDraft(Object.fromEntries(nextExams.map((exam: Exam) => [exam.id, {
        mulaiAt: toLocalInput(exam.mulaiAt),
        selesaiAt: toLocalInput(exam.selesaiAt),
      }] )));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const activeCount = useMemo(() => exams.filter((exam) => exam.isActive).length, [exams]);
  const questionCount = useMemo(() => exams.reduce((sum, exam) => sum + exam._count.questions, 0), [exams]);

  async function patch(id: string, data: Partial<Exam>) {
    setError("");
    const r = await fetch(`/api/admin/exams/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setError(d.error || "Perubahan belum dapat disimpan");
      await load();
      return;
    }
    setSaved("Perubahan tersimpan");
    window.setTimeout(() => setSaved(""), 1800);
    await load();
  }

  const upd = (id: string, key: keyof Exam, value: unknown) =>
    setExams((items) => items.map((item) => (item.id === id ? { ...item, [key]: value } : item)));

  function updSchedule(id: string, key: "mulaiAt" | "selesaiAt", value: string) {
    setScheduleDraft((draft) => ({
      ...draft,
      [id]: {
        mulaiAt: draft[id]?.mulaiAt ?? "",
        selesaiAt: draft[id]?.selesaiAt ?? "",
        [key]: value,
      },
    }));
  }

  async function saveSchedule(id: string) {
    const draft = scheduleDraft[id];
    if (!draft) return;
    await patch(id, {
      mulaiAt: draft.mulaiAt ? new Date(draft.mulaiAt).toISOString() : null,
      selesaiAt: draft.selesaiAt ? new Date(draft.selesaiAt).toISOString() : null,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Perencanaan</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">Ujian & Jadwal</h1>
          <p className="mt-1 text-sm text-slate-500">Susun soal, waktu pelaksanaan, dan pengaturan pengerjaan.</p>
        </div>
        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-4 text-sm font-bold text-white shadow-[0_8px_18px_rgba(15,118,110,.16)]" onClick={() => document.querySelector<HTMLInputElement>("input[data-exam-title]")?.focus()}>
          <Plus className="h-4 w-4" /> Ujian Baru
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">Ujian aktif</span><CalendarDays className="h-4 w-4 text-teal-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{activeCount}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">Total soal</span><FileQuestion className="h-4 w-4 text-teal-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{questionCount}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">Peserta masuk</span><Users className="h-4 w-4 text-teal-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-950">{exams.reduce((sum, exam) => sum + exam._count.submissions, 0)}</p></div>
      </div>

      {(saved || error) && <div className={`rounded-xl border px-4 py-3 text-sm font-semibold ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error || saved}</div>}

      {loading ? (
        <div className="grid min-h-52 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500"><LoaderCircle className="h-6 w-6 animate-spin" /></div>
      ) : (
        <div className="space-y-4">
          {exams.map((exam) => (
            <article key={exam.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_4px_18px_rgba(15,23,42,.04)]">
              <div className="flex flex-col gap-4 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between md:p-5">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded-md bg-teal-50 px-2 py-1 text-[10.5px] font-extrabold text-teal-800">KELAS {exam.tingkat}</span>
                    {exam.isActive && <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[10.5px] font-bold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Aktif</span>}
                  </div>
                  <input data-exam-title={exam.id} className="w-full max-w-xl border-0 bg-transparent text-lg font-extrabold text-slate-950 outline-none placeholder:text-slate-400 focus:ring-0" value={exam.judul} onChange={(event) => upd(exam.id, "judul", event.target.value)} onBlur={() => patch(exam.id, { judul: exam.judul })} />
                  <p className="mt-1 text-xs text-slate-500">{exam._count.questions} soal · {exam._count.submissions} peserta masuk</p>
                </div>

                <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 md:min-w-44">
                  <span>Status ujian</span>
                  <input type="checkbox" checked={exam.isActive} onChange={(event) => patch(exam.id, { isActive: event.target.checked })} className="peer sr-only" />
                  <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-[#0f766e] after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                </label>
              </div>

              <div className="grid gap-5 p-4 md:grid-cols-[1fr_1fr] md:p-5">
                <div>
                  <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500"><Clock3 className="h-4 w-4 text-teal-700" /> Jadwal pelaksanaan</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-[11.5px] font-bold text-slate-600">Mulai<input type="datetime-local" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-600" value={scheduleDraft[exam.id]?.mulaiAt ?? ""} onChange={(event) => updSchedule(exam.id, "mulaiAt", event.target.value)} /></label>
                    <label className="text-[11.5px] font-bold text-slate-600">Selesai<input type="datetime-local" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-600" value={scheduleDraft[exam.id]?.selesaiAt ?? ""} onChange={(event) => updSchedule(exam.id, "selesaiAt", event.target.value)} /></label>
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs font-extrabold uppercase text-slate-500">Waktu pengerjaan</p><button type="button" onClick={() => saveSchedule(exam.id)} className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-extrabold text-teal-800 hover:bg-teal-100">Simpan jadwal</button></div>
                  <div className="grid grid-cols-3 gap-2">
                    {([["durasiMenit", "Durasi"], ["toleransiMenit", "Toleransi"], ["minMenit", "Minimal"]] as const).map(([key, label]) => (
                      <label key={key} className="text-[10.5px] font-bold text-slate-500">{label}<div className="mt-1 flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-2"><input type="number" className="min-w-0 flex-1 border-0 bg-transparent text-sm font-extrabold text-slate-900 outline-none" value={exam[key]} onChange={(event) => upd(exam.id, key, Number(event.target.value))} onBlur={() => patch(exam.id, { [key]: exam[key] })} /><span className="text-[9.5px]">mnt</span></div></label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5">
                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                  <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={exam.acakSoal} onChange={(event) => patch(exam.id, { acakSoal: event.target.checked })} className="h-4 w-4 accent-teal-700" /> Acak soal</label>
                  <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={exam.acakOpsi} onChange={(event) => patch(exam.id, { acakOpsi: event.target.checked })} className="h-4 w-4 accent-teal-700" /> Acak opsi</label>
                </div>
                <Link href={`/admin/ujian/${exam.id}`} className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-extrabold text-slate-700 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800">Kelola soal <ChevronRight className="h-4 w-4" /></Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
