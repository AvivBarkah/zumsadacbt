"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  FolderOpen,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Teks } from "@/components/Teks";
import RichTextEditor from "@/components/RichTextEditor";
import CustomSelect from "@/components/CustomSelect";

type Q = {
  id?: string;
  urutan?: number;
  tipe: "PG" | "ISIAN";
  teks: string;
  opsi: string[];
  kunci: string | null;
  bobot: number;
};
type Exam = { id: string; judul: string; tingkat: string; questions: Q[] };
const blank = (tipe: "PG" | "ISIAN"): Q => ({
  tipe,
  teks: "",
  opsi: ["", "", "", "", ""],
  kunci: null,
  bobot: tipe === "PG" ? 3 : 8,
});

export default function EditSoal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [exam, setExam] = useState<Exam | null>(null);
  const [form, setForm] = useState<Q | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [bulk, setBulk] = useState({ PG: "", ISIAN: "" });
  const [filterTipe, setFilterTipe] = useState<"ALL" | "PG" | "ISIAN">("ALL");
  const [search, setSearch] = useState("");
  const [optionModes, setOptionModes] = useState<Record<number, "auto" | "ar" | "ltr">>({});
  const editorRef = useRef<HTMLDivElement>(null);

  // Modal Ambil dari Bank Soal
  const [bankOpen, setBankOpen] = useState(false);
  const [banks, setBanks] = useState<{ id: string; judul: string; mapel: string; tingkat: string; _count: { questions: number } }[]>([]);
  const [selectedBankId, setSelectedBankId] = useState("");
  const [bankQuestions, setBankQuestions] = useState<(Q & { id: string })[]>([]);
  const [pickedIds, setPickedIds] = useState<Set<string>>(new Set());
  const [bankLoading, setBankLoading] = useState(false);
  const [copyingBank, setCopyingBank] = useState(false);

  const load = () =>
    fetch(`/api/admin/exams/${id}`)
      .then((r) => r.json())
      .then((d) => setExam(d.exam));

  useEffect(() => {
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openBankModal() {
    setBankOpen(true);
    setBankLoading(true);
    try {
      const r = await fetch("/api/admin/bank-soal");
      const d = await r.json().catch(() => ({}));
      const list = d.banks || [];
      setBanks(list);
      const firstId = list[0]?.id || "";
      setSelectedBankId(firstId);
      if (firstId) await loadBankQuestions(firstId);
      else setBankQuestions([]);
    } finally {
      setBankLoading(false);
    }
  }

  async function loadBankQuestions(bankId: string) {
    setSelectedBankId(bankId);
    setBankLoading(true);
    try {
      const r = await fetch(`/api/admin/bank-soal/${bankId}`);
      const d = await r.json().catch(() => ({}));
      const qs: (Q & { id: string })[] = d.bank?.questions || [];
      setBankQuestions(qs);
      setPickedIds(new Set(qs.map((q) => q.id)));
    } finally {
      setBankLoading(false);
    }
  }

  async function copyFromBank() {
    if (!selectedBankId || pickedIds.size === 0) return;
    setCopyingBank(true);
    try {
      const r = await fetch(`/api/admin/exams/${id}/import-bank`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankId: selectedBankId,
          questionIds: Array.from(pickedIds),
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal menyalin soal dari bank soal");
        return;
      }
      setBankOpen(false);
      setMsg(`${d.copied || 0} soal berhasil disalin dari Bank Soal.`);
      setTimeout(() => setMsg(""), 2500);
      load();
    } finally {
      setCopyingBank(false);
    }
  }

  function openEditor(q: Q) {
    setErr("");
    setForm(q);
    setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  async function save() {
    if (!form) return;
    setErr("");
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/exams/${id}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (!r.ok) return setErr(d.error || "Gagal menyimpan");
      setForm(null);
      setMsg("Soal berhasil disimpan.");
      setTimeout(() => setMsg(""), 2000);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function del(qid: string) {
    if (!confirm("Hapus soal ini? Jawaban siswa untuk soal ini juga ikut terhapus.")) return;
    await fetch(`/api/admin/exams/${id}/questions?qid=${qid}`, { method: "DELETE" });
    load();
  }

  async function samakan(tipe: "PG" | "ISIAN") {
    const bobot = Number(bulk[tipe]);
    if (!(bobot >= 0) || bulk[tipe] === "") return;
    await fetch(`/api/admin/exams/${id}/questions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipe, bobot }),
    });
    setMsg(`Bobot semua soal ${tipe} diubah menjadi ${bobot}.`);
    setTimeout(() => setMsg(""), 2000);
    load();
  }

  const qs = exam?.questions || [];
  const total = qs.reduce((a, q) => a + Number(q.bobot), 0);
  const nPg = qs.filter((q) => q.tipe === "PG").length;
  const nIsian = qs.length - nPg;

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return qs
      .map((q, idx) => ({ q, no: idx + 1 }))
      .filter(({ q }) => {
        if (filterTipe !== "ALL" && q.tipe !== filterTipe) return false;
        if (needle) {
          const plain = q.teks.replace(/<[^>]+>/g, " ").toLowerCase();
          if (!plain.includes(needle)) return false;
        }
        return true;
      });
  }, [qs, filterTipe, search]);

  if (!exam) {
    return (
      <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="space-y-2">
        <Link
          href="/admin/ujian"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] transition hover:text-[#0f766e]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke daftar ujian
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f766e]">
                KELAS {exam.tingkat}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
                Kelola Soal
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#0f172a] sm:text-2xl">
              {exam.judul}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openBankModal}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#0d9488] bg-[#f0fdfa] px-3.5 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100 active:scale-[0.99]"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Ambil dari Bank Soal</span>
            </button>
            <button
              type="button"
              onClick={() => openEditor(blank("PG"))}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              <span>Soal PG</span>
            </button>
            <button
              type="button"
              onClick={() => openEditor(blank("ISIAN"))}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:text-[#0f766e] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              <span>Soal Isian</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ringkasan & Samakan Bobot (Mobile-First) */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="h-1 w-full bg-[#0d9488]" />
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 font-bold text-[#0f172a]">
              {qs.length} Soal ({nPg} PG &middot; {nIsian} Isian)
            </span>
            <span className="rounded-lg border border-[#ccfbf1] bg-[#f0fdfa] px-3 py-1.5 font-bold text-[#0f766e]">
              Total Poin: {total} (Skala 0–100)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(["PG", "ISIAN"] as const).map((t) => (
              <div
                key={t}
                className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-1.5 pl-3"
              >
                <span className="text-[11px] font-bold text-[#64748b]">Bobot {t}</span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  placeholder="0"
                  className="h-8 w-16 rounded-lg border border-[#e2e8f0] bg-white px-2 text-center text-sm font-bold text-[#0f172a] outline-none focus:border-[#0d9488]"
                  value={bulk[t]}
                  onChange={(e) => setBulk({ ...bulk, [t]: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => samakan(t)}
                  className="h-8 flex-1 rounded-lg bg-white px-2.5 text-[11px] font-bold text-[#0f766e] ring-1 ring-[#e2e8f0] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] sm:flex-none"
                >
                  Terapkan
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669]">
          <Check className="h-4 w-4" />
          <span>{msg}</span>
        </div>
      )}

      {/* Editor Soal (Mobile-First) */}
      {form && (
        <div
          ref={editorRef}
          className="overflow-hidden rounded-2xl border-2 border-[#0d9488]/40 bg-white shadow-[0_8px_24px_rgba(13,148,136,0.1)]"
        >
          <div className="flex items-center justify-between bg-[#0f766e] px-4 py-3 text-white sm:px-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-200">
                {form.id ? "Edit Soal" : "Tambah Soal Baru"}
              </p>
              <h2 className="text-sm font-bold">
                {form.tipe === "PG" ? "Pilihan Ganda" : "Isian / Uraian"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="Tutup editor"
              className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Kiri: Pertanyaan & Opsi */}
            <div className="space-y-4 border-b border-[#f1f5f9] p-4 sm:p-5 lg:border-b-0 lg:border-r">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Teks Soal
                  </label>
                  <span className="text-[11px] text-[#64748b]">Arab / Latin / Garis Bawah</span>
                </div>
                <RichTextEditor
                  value={form.teks}
                  onChange={(teks) => setForm({ ...form, teks })}
                  placeholder="Tulis atau tempel soal di sini..."
                />
              </div>

              {form.tipe === "PG" && (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Opsi Jawaban
                    </label>
                    <span className="text-[11px] text-[#64748b]">Ketuk huruf untuk kunci</span>
                  </div>

                  <div className="space-y-2.5">
                    {"ABCDE".split("").map((letter, index) => {
                      const isKey = form.kunci === letter;
                      const mode = optionModes[index] || "auto";
                      return (
                        <div
                          key={letter}
                          className={`rounded-xl border p-2.5 transition ${
                            isKey
                              ? "border-[#0d9488] bg-[#f0fdfa]/70"
                              : "border-[#e2e8f0] bg-[#f8fafc]/60"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, kunci: letter })}
                              title={`Tetapkan ${letter} sebagai kunci`}
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold transition ${
                                isKey
                                  ? "bg-[#0d9488] text-white shadow-sm"
                                  : "border border-[#e2e8f0] bg-white text-slate-600 hover:border-[#0d9488]"
                              }`}
                            >
                              {letter}
                            </button>

                            <input
                              dir={mode === "ar" ? "rtl" : mode === "ltr" ? "ltr" : "auto"}
                              lang={mode === "ar" ? "ar" : "id"}
                              className={`h-10 min-w-0 flex-1 rounded-lg border border-[#e2e8f0] bg-white px-3 text-base font-medium text-[#0f172a] outline-none focus:border-[#0d9488] sm:text-sm ${
                                mode === "ar" ? "font-quran text-lg leading-8" : ""
                              }`}
                              value={form.opsi[index] || ""}
                              placeholder={index >= 4 ? "Opsi E (opsional)" : `Tulis opsi ${letter}`}
                              onChange={(event) => {
                                const options = [...form.opsi];
                                options[index] = event.target.value;
                                setForm({ ...form, opsi: options });
                              }}
                            />

                            <CustomSelect
                              ariaLabel={`Arah teks opsi ${letter}`}
                              className="w-[82px] shrink-0"
                              buttonClassName="h-10 rounded-lg border border-[#e2e8f0] bg-white px-2 text-[11px] font-bold text-[#64748b]"
                              options={[
                                { value: "auto", label: "Auto" },
                                { value: "ar", label: "Arab" },
                                { value: "ltr", label: "Latin" },
                              ]}
                              value={mode}
                              onChange={(val) =>
                                setOptionModes((modes) => ({
                                  ...modes,
                                  [index]: val as "auto" | "ar" | "ltr",
                                }))
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Kanan / Bawah di HP: Bobot, Pratinjau, Simpan */}
            <aside className="space-y-4 bg-[#f8fafc] p-4 sm:p-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Bobot Poin
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-base font-extrabold text-[#0f172a] outline-none focus:border-[#0d9488] sm:text-sm"
                  value={form.bobot}
                  onChange={(event) => setForm({ ...form, bobot: Number(event.target.value) })}
                />
              </div>

              {form.teks && (
                <div>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Pratinjau Siswa
                  </p>
                  <div className="max-h-60 overflow-y-auto rounded-xl border border-[#e2e8f0] bg-white p-3.5 text-sm">
                    <Teks>{form.teks}</Teks>
                  </div>
                </div>
              )}

              {err && (
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] p-3 text-xs font-semibold text-[#e11d48]">
                  {err}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setForm(null)}
                  className="h-11 rounded-xl border border-[#e2e8f0] bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={save}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] disabled:opacity-60"
                >
                  {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>{saving ? "Menyimpan..." : "Simpan Soal"}</span>
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Filter & Pencarian Soal (Sangat membantu di HP) */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              ["ALL", `Semua (${qs.length})`],
              ["PG", `PG (${nPg})`],
              ["ISIAN", `Isian (${nIsian})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterTipe(key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                filterTipe === key
                  ? "bg-[#0d9488] text-white"
                  : "border border-[#e2e8f0] bg-white text-[#64748b] hover:bg-[#f0fdfa]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari isi soal..."
            className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 pl-9 pr-3 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
          />
        </div>
      </div>

      {/* Daftar Soal */}
      <div className="space-y-3">
        {shown.map(({ q, no }) => (
          <div
            key={q.id}
            className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] pb-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-[#0d9488] px-2 font-bold text-white">
                  {no}
                </span>
                <span className="rounded-full bg-[#f0fdfa] px-2.5 py-0.5 font-bold text-[#0f766e]">
                  {q.tipe === "PG" ? "Pilihan Ganda" : "Isian"}
                </span>
                <span className="font-semibold text-[#64748b]">Bobot {q.bobot}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    openEditor({ ...q, opsi: [...q.opsi, "", "", "", "", ""].slice(0, 5) })
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Ubah</span>
                </button>
                <button
                  type="button"
                  onClick={() => del(q.id!)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3 text-xs font-bold text-[#e11d48] transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Hapus</span>
                </button>
              </div>
            </div>

            <div className="text-sm text-[#0f172a]">
              <Teks>{q.teks}</Teks>
            </div>

            {q.tipe === "PG" && (
              <ul className="mt-3 space-y-1.5 text-sm">
                {q.opsi.map(
                  (o, k) =>
                    o.trim() && (
                      <li
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 ${
                          q.kunci === "ABCDE"[k]
                            ? "border-[#0d9488] bg-[#f0fdfa] font-semibold text-[#0f172a]"
                            : "border-transparent bg-slate-50/70 text-slate-700"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            q.kunci === "ABCDE"[k]
                              ? "bg-[#0d9488] text-white"
                              : "bg-white text-slate-500 ring-1 ring-slate-200"
                          }`}
                        >
                          {"ABCDE"[k]}
                        </span>
                        <Teks className="min-w-0 flex-1">{o}</Teks>
                        {q.kunci === "ABCDE"[k] && (
                          <span className="shrink-0 rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-bold text-[#059669]">
                            ✓ Kunci
                          </span>
                        )}
                      </li>
                    )
                )}
              </ul>
            )}
          </div>
        ))}

        {shown.length === 0 && (
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center text-sm text-[#64748b]">
            {qs.length === 0 ? "Belum ada soal." : "Tidak ada soal yang cocok dengan filter."}
          </div>
        )}
      </div>

      {/* Modal Ambil dari Bank Soal */}
      {bankOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !copyingBank && setBankOpen(false)}
          />
          <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">Ambil Soal dari Bank Soal</h2>
                <p className="text-xs text-teal-100">
                  Soal akan disalin ke ujian ini tanpa mengubah Bank Soal asli.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBankOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {banks.length === 0 && !bankLoading ? (
                <div className="rounded-2xl border border-[#e2e8f0] bg-slate-50 p-6 text-center text-xs text-[#64748b]">
                  Belum ada Bank Soal. Buat dulu di menu <b>Bank Soal</b>.
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Pilih Bank Soal
                    </label>
                    <CustomSelect
                      buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
                      options={banks.map((b) => ({
                        value: b.id,
                        label: `[Kelas ${b.tingkat}] ${b.judul} (${b._count.questions} soal)`,
                      }))}
                      value={selectedBankId}
                      onChange={(val) => loadBankQuestions(val)}
                      placeholder="Pilih Bank Soal"
                    />
                  </div>

                  {bankLoading ? (
                    <div className="flex items-center justify-center py-8 text-xs font-bold text-[#0d9488]">
                      <LoaderCircle className="mr-2 h-5 w-5 animate-spin" /> Memuat soal...
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-[#64748b]">
                        <span>{pickedIds.size} / {bankQuestions.length} soal dipilih</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setPickedIds(new Set(bankQuestions.map((q) => q.id)))}
                            className="text-[#0d9488] hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <button
                            type="button"
                            onClick={() => setPickedIds(new Set())}
                            className="text-slate-500 hover:underline"
                          >
                            Kosongkan
                          </button>
                        </div>
                      </div>

                      <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-[#e2e8f0] p-3">
                        {bankQuestions.map((q) => {
                          const checked = pickedIds.has(q.id);
                          return (
                            <label
                              key={q.id}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                                checked ? "border-[#0d9488] bg-[#f0fdfa]" : "border-slate-100 bg-white"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = new Set(pickedIds);
                                  if (e.target.checked) next.add(q.id);
                                  else next.delete(q.id);
                                  setPickedIds(next);
                                }}
                                className="mt-0.5 h-4 w-4 accent-[#0d9488]"
                              />
                              <div className="min-w-0 flex-1">
                                <span className="font-extrabold text-[#0f766e]">
                                  #{q.urutan} [{q.tipe}]{" "}
                                </span>
                                <span className="text-[#0f172a]">
                                  {q.teks.replace(/<[^>]*>/g, "").slice(0, 120)}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                        {bankQuestions.length === 0 && (
                          <p className="py-6 text-center text-xs text-[#64748b]">
                            Bank soal ini masih kosong.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#f1f5f9] bg-slate-50 px-6 py-4">
              <button
                type="button"
                disabled={copyingBank}
                onClick={() => setBankOpen(false)}
                className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={copyingBank || pickedIds.size === 0}
                onClick={copyFromBank}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-50"
              >
                {copyingBank && <LoaderCircle className="h-4 w-4 animate-spin" />}
                <span>Salin {pickedIds.size} Soal ke Ujian</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
