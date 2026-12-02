"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FileUp,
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
  topik?: string | null;
};

type Bank = {
  id: string;
  judul: string;
  mapel: string;
  tingkat: string;
  kategori: string;
  questions: Q[];
};

const blank = (tipe: "PG" | "ISIAN"): Q => ({
  tipe,
  teks: "",
  opsi: ["", "", "", "", ""],
  kunci: null,
  bobot: tipe === "PG" ? 3 : 8,
  topik: "",
});

export default function BankSoalDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [bank, setBank] = useState<Bank | null>(null);
  const [form, setForm] = useState<Q | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [bulk, setBulk] = useState({ PG: "", ISIAN: "" });
  const [filterTipe, setFilterTipe] = useState<"ALL" | "PG" | "ISIAN">("ALL");
  const [search, setSearch] = useState("");
  const [optionModes, setOptionModes] = useState<Record<number, "auto" | "ar" | "ltr">>({});

  // Import Word (.docx) state
  const [importOpen, setImportOpen] = useState(false);
  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [previewData, setPreviewData] = useState<{
    questions: Q[];
    warnings: string[];
  } | null>(null);
  const [importErr, setImportErr] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = () =>
    fetch(`/api/admin/bank-soal/${id}`)
      .then((r) => r.json())
      .then((d) => setBank(d.bank || null));

  useEffect(() => {
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  function openEditor(q: Q) {
    setErr("");
    setForm({ ...q, topik: q.topik || "" });
    setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  async function save() {
    if (!form) return;
    setErr("");
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/bank-soal/${id}/questions`, {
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
    if (!window.confirm("Hapus soal ini dari bank soal?")) return;
    const r = await fetch(`/api/admin/bank-soal/${id}/questions?qid=${qid}`, {
      method: "DELETE",
    });
    if (r.ok) load();
  }

  async function samakan(tipe: "PG" | "ISIAN") {
    const val = Number(bulk[tipe]);
    if (!(val > 0)) return;
    const r = await fetch(`/api/admin/bank-soal/${id}/questions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipe, bobot: val }),
    });
    if (!r.ok) return;
    setBulk({ ...bulk, [tipe]: "" });
    setMsg(`Bobot seluruh soal ${tipe} disamakan menjadi ${val}.`);
    setTimeout(() => setMsg(""), 2500);
    load();
  }

  async function handleSelectDocx(file: File) {
    setImportErr("");
    setPreviewData(null);
    setDocxFile(file);
    setPreviewLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch(`/api/admin/bank-soal/${id}/import-docx?preview=1`, {
        method: "POST",
        body: fd,
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setImportErr(d.error || "Gagal membaca file .docx");
        return;
      }
      setPreviewData({
        questions: d.questions || [],
        warnings: d.warnings || [],
      });
    } finally {
      setPreviewLoading(false);
    }
  }

  async function confirmImportDocx() {
    if (!docxFile) return;
    setImportErr("");
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", docxFile);
      const r = await fetch(`/api/admin/bank-soal/${id}/import-docx`, {
        method: "POST",
        body: fd,
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setImportErr(d.error || "Gagal mengimpor soal");
        return;
      }
      setImportOpen(false);
      setDocxFile(null);
      setPreviewData(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMsg(`${d.imported || 0} soal dari Word berhasil ditambahkan ke Bank Soal.`);
      setTimeout(() => setMsg(""), 3000);
      load();
    } finally {
      setImporting(false);
    }
  }

  const qs = useMemo(() => bank?.questions || [], [bank]);
  const nPg = qs.filter((q) => q.tipe === "PG").length;
  const nIsian = qs.filter((q) => q.tipe === "ISIAN").length;
  const totalBobot = qs.reduce((a, q) => a + q.bobot, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return qs.filter((item) => {
      if (filterTipe !== "ALL" && item.tipe !== filterTipe) return false;
      if (q && !item.teks.toLowerCase().includes(q) && !(item.topik || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [qs, filterTipe, search]);

  if (!bank) {
    return (
      <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-2">
        <Link
          href="/admin/bank-soal"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] transition hover:text-[#0f766e]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Bank Soal
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f766e]">
                KELAS {bank.tingkat}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
                {bank.mapel} &middot; {bank.kategori}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#0f172a] sm:text-2xl">
              {bank.judul}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setImportErr("");
                setPreviewData(null);
                setDocxFile(null);
                setImportOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#0d9488] bg-[#f0fdfa] px-3.5 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100"
            >
              <FileUp className="h-4 w-4" />
              <span>Impor Word (.docx)</span>
            </button>
            <button
              type="button"
              onClick={() => openEditor(blank("PG"))}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
            >
              <Plus className="h-4 w-4" />
              <span>Soal PG</span>
            </button>
            <button
              type="button"
              onClick={() => openEditor(blank("ISIAN"))}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:text-[#0f766e]"
            >
              <Plus className="h-4 w-4" />
              <span>Soal Isian</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ringkasan & Samakan Bobot */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
        <div className="h-1 w-full bg-[#0d9488]" />
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 font-bold text-[#0f172a]">
              PG: <span className="text-[#0d9488]">{nPg}</span>
            </span>
            <span className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 font-bold text-[#0f172a]">
              Isian: <span className="text-[#0d9488]">{nIsian}</span>
            </span>
            <span className="rounded-lg border border-[#ccfbf1] bg-[#f0fdfa] px-3 py-1.5 font-extrabold text-[#0f766e]">
              Total: {qs.length} soal &middot; Bobot {totalBobot}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(["PG", "ISIAN"] as const).map((t) => (
              <div key={t} className="flex items-center gap-1.5">
                <span className="font-semibold text-[#64748b]">Bobot {t}:</span>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  placeholder={t === "PG" ? "3" : "8"}
                  className="h-9 w-16 rounded-xl border border-[#e2e8f0] bg-slate-50 px-2 text-center font-bold outline-none focus:border-[#0d9488] focus:bg-white"
                  value={bulk[t]}
                  onChange={(e) => setBulk({ ...bulk, [t]: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => samakan(t)}
                  className="h-9 rounded-xl border border-[#e2e8f0] bg-white px-2.5 font-bold text-[#0f172a] hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
                >
                  Samakan
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {msg && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669] shadow-lg">
          <Check className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Editor Soal */}
      {form && (
        <div ref={editorRef} className="overflow-hidden rounded-2xl border-2 border-[#0d9488] bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-[#f1f5f9] bg-[#f0fdfa] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#0d9488] px-2 py-0.5 text-[10.5px] font-extrabold text-white">
                {form.tipe}
              </span>
              <h2 className="text-sm font-extrabold text-[#0f172a]">
                {form.id ? `Edit Soal #${form.urutan}` : `Tambah Soal ${form.tipe}`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-6 p-5 lg:grid-cols-[1fr_280px]">
            <div className="space-y-4">
              {err && (
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-4 py-2.5 text-xs font-bold text-[#e11d48]">
                  {err}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Teks Pertanyaan (Mendukung Arab &amp; Rumus LaTeX)
                </label>
                <RichTextEditor
                  value={form.teks}
                  onChange={(teks) => setForm({ ...form, teks })}
                />
              </div>

              {form.tipe === "PG" && (
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Pilihan Jawaban &amp; Kunci
                  </label>
                  {(["A", "B", "C", "D", "E"] as const).map((L, idx) => {
                    const isKey = form.kunci === L;
                    const mode = optionModes[idx] || "auto";
                    return (
                      <div
                        key={L}
                        className={`flex flex-wrap items-center gap-2 rounded-xl border p-2 ${
                          isKey ? "border-[#0d9488] bg-[#f0fdfa]" : "border-[#e2e8f0] bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, kunci: L })}
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-extrabold transition ${
                            isKey
                              ? "bg-[#0d9488] text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-teal-100"
                          }`}
                        >
                          {L}
                        </button>
                        <input
                          dir={mode === "ar" ? "rtl" : mode === "ltr" ? "ltr" : "auto"}
                          className={`min-w-0 flex-1 bg-transparent px-2 text-sm outline-none ${
                            mode === "ar" ? "font-quran text-lg" : ""
                          }`}
                          placeholder={`Opsi ${L}`}
                          value={form.opsi[idx] || ""}
                          onChange={(e) => {
                            const next = [...form.opsi];
                            next[idx] = e.target.value;
                            setForm({ ...form, opsi: next });
                          }}
                        />
                        <CustomSelect
                          className="w-[82px] shrink-0"
                          buttonClassName="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-bold text-slate-600"
                          options={[
                            { value: "auto", label: "Auto" },
                            { value: "ar", label: "Arab" },
                            { value: "ltr", label: "Latin" },
                          ]}
                          value={mode}
                          onChange={(val) =>
                            setOptionModes({
                              ...optionModes,
                              [idx]: val as "auto" | "ar" | "ltr",
                            })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="space-y-4">
              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Bobot Nilai
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-sm font-extrabold outline-none focus:border-[#0d9488]"
                    value={form.bobot}
                    onChange={(e) => setForm({ ...form, bobot: Number(e.target.value) || 1 })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Topik / Indikator (Opsional)
                  </label>
                  <input
                    value={form.topik || ""}
                    onChange={(e) => setForm({ ...form, topik: e.target.value })}
                    placeholder="Misal: Bab Zakat / Aljabar"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-semibold outline-none focus:border-[#0d9488]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] text-xs font-bold text-white shadow-sm hover:bg-[#0f766e] disabled:opacity-60"
                >
                  {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>{saving ? "Menyimpan..." : "Simpan Soal"}</span>
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-1.5">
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
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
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
            placeholder="Cari isi soal atau topik..."
            className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 pl-9 pr-3 text-xs font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
          />
        </div>
      </div>

      {/* Daftar Soal */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-8 text-center text-sm text-[#64748b]">
            Belum ada soal di bank soal ini. Tambah manual atau klik <b>Impor Word (.docx)</b>.
          </div>
        ) : (
          filtered.map((q) => (
            <div key={q.id} className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] pb-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-[#0f172a] px-2 py-0.5 font-extrabold text-white">
                    #{q.urutan}
                  </span>
                  <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 font-extrabold text-[#0f766e]">
                    {q.tipe}
                  </span>
                  <span className="font-bold text-[#64748b]">Bobot: {q.bobot}</span>
                  {q.topik && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {q.topik}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditor(q)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e2e8f0] px-2.5 text-xs font-bold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0f766e]"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => q.id && del(q.id)}
                    className="inline-flex h-8 items-center rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-2.5 text-xs font-bold text-[#e11d48] hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 text-sm text-[#0f172a]">
                <Teks>{q.teks}</Teks>
              </div>

              {q.tipe === "PG" && (
                <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {q.opsi.map((opt, idx) => {
                    if (!opt.trim()) return null;
                    const L = ["A", "B", "C", "D", "E"][idx];
                    const isKey = q.kunci === L;
                    return (
                      <div
                        key={L}
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                          isKey
                            ? "border-[#0d9488] bg-[#f0fdfa] font-bold text-[#0f766e]"
                            : "border-[#f1f5f9] bg-slate-50/60 text-slate-700"
                        }`}
                      >
                        <span className="font-extrabold">{L}.</span>
                        <div className="min-w-0 flex-1">
                          <Teks>{opt}</Teks>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal Impor Word (.docx) */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !importing && setImportOpen(false)}
          />
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">Impor Soal dari Microsoft Word (.docx)</h2>
                <p className="text-xs text-teal-100">
                  Mendukung soal PG, Isian, teks Arab, dan penomoran otomatis Word.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] p-4 text-xs text-[#0f766e]">
                <p className="font-extrabold">Format Penulisan di Word (.docx):</p>
                <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-white/80 p-3 font-mono text-[11px] text-[#0f172a]">
{`1. Siapa pendiri Nahdlatul Ulama?
A. KH Hasyim Asy'ari
B. KH Ahmad Dahlan
C. KH Wahid Hasyim
D. KH Bisri Syansuri
Kunci: A

2. Jelaskan pengertian Aswaja!
Bobot: 5`}
                </pre>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSelectDocx(f);
                  }}
                  className="block w-full rounded-xl border border-dashed border-[#0d9488] bg-slate-50 p-4 text-xs font-semibold text-[#0f172a] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0d9488] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
              </div>

              {importErr && (
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-4 py-3 text-xs font-bold text-[#e11d48]">
                  {importErr}
                </div>
              )}

              {previewLoading && (
                <div className="flex items-center justify-center gap-2 py-6 text-xs font-bold text-[#0d9488]">
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  <span>Membaca &amp; mengurai file Word...</span>
                </div>
              )}

              {previewData && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-slate-50 px-4 py-2.5 text-xs font-bold">
                    <span>
                      Terdeteksi:{" "}
                      <span className="text-[#0d9488]">{previewData.questions.length} soal</span>
                    </span>
                    <span className="text-[#64748b]">
                      PG: {previewData.questions.filter((q) => q.tipe === "PG").length} &middot;
                      Isian: {previewData.questions.filter((q) => q.tipe === "ISIAN").length}
                    </span>
                  </div>

                  {previewData.warnings.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle className="h-4 w-4" /> Catatan:
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">
                        {previewData.warnings.slice(0, 6).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-[#e2e8f0] p-3">
                    {previewData.questions.map((q, idx) => (
                      <div key={idx} className="border-b border-slate-100 pb-2 text-xs last:border-0">
                        <p className="font-bold text-[#0f172a]">
                          #{idx + 1} [{q.tipe}] {q.teks.slice(0, 110)}
                          {q.teks.length > 110 ? "..." : ""}
                        </p>
                        {q.tipe === "PG" && (
                          <p className="mt-0.5 text-[11px] text-[#64748b]">
                            Opsi: {q.opsi.filter((o) => o.trim()).length} &middot; Kunci:{" "}
                            <span className="font-bold text-[#0d9488]">{q.kunci || "-"}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#f1f5f9] bg-slate-50 px-6 py-4">
              <button
                type="button"
                disabled={importing}
                onClick={() => setImportOpen(false)}
                className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || !previewData || previewData.questions.length === 0}
                onClick={confirmImportDocx}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-50"
              >
                {importing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                <span>
                  {importing
                    ? "Mengimpor..."
                    : `Simpan ${previewData?.questions.length || 0} Soal`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
