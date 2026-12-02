"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FolderOpen,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

type Bank = {
  id: string;
  judul: string;
  kategori: "MAPEL" | "OLIMPIADE" | "TRYOUT" | "TES";
  mapel: string;
  tingkat: "X" | "XI" | "XII";
  deskripsi: string | null;
  _count: { questions: number };
};

const KATEGORI_LABEL: Record<Bank["kategori"], string> = {
  MAPEL: "Mata Pelajaran",
  OLIMPIADE: "Olimpiade",
  TRYOUT: "Tryout",
  TES: "Tes / Lainnya",
};

export default function BankSoalPage() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTingkat, setFilterTingkat] = useState("");
  const [filterKat, setFilterKat] = useState("");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    judul: "",
    mapel: "",
    tingkat: "XI" as "X" | "XI" | "XII",
    kategori: "MAPEL" as Bank["kategori"],
    deskripsi: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/bank-soal");
      const d = await r.json();
      setBanks(d.banks || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function createBank(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setCreating(true);
    try {
      const r = await fetch("/api/admin/bank-soal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal membuat bank soal");
        return;
      }
      setShowNew(false);
      setForm({ judul: "", mapel: "", tingkat: "XI", kategori: "MAPEL", deskripsi: "" });
      load();
    } finally {
      setCreating(false);
    }
  }

  async function removeBank(bank: Bank) {
    if (!window.confirm(`Hapus bank soal "${bank.judul}" beserta ${bank._count.questions} soal di dalamnya?`)) {
      return;
    }
    await fetch(`/api/admin/bank-soal/${bank.id}`, { method: "DELETE" });
    load();
  }

  const shown = useMemo(() => {
    const q = search.toLowerCase().trim();
    return banks.filter((b) => {
      if (filterTingkat && b.tingkat !== filterTingkat) return false;
      if (filterKat && b.kategori !== filterKat) return false;
      if (
        q &&
        !b.judul.toLowerCase().includes(q) &&
        !b.mapel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [banks, filterTingkat, filterKat, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            Persiapan Materi
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Bank Soal
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b]">
            Kumpulkan soal per mata pelajaran &amp; tingkat (ketik manual atau impor Word .docx) untuk dipakai di berbagai ujian.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErr("");
            setShowNew(true);
          }}
          className="inline-flex h-10 items-center gap-2 self-start rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
        >
          <Plus className="h-4 w-4" />
          <span>Buat Bank Soal</span>
        </button>
      </div>

      {/* Filter */}
      <div className="grid gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm sm:grid-cols-3">
        <CustomSelect
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
          options={[
            { value: "", label: "Semua Tingkat (X, XI, XII)" },
            { value: "X", label: "Kelas X" },
            { value: "XI", label: "Kelas XI" },
            { value: "XII", label: "Kelas XII" },
          ]}
          value={filterTingkat}
          onChange={setFilterTingkat}
        />

        <CustomSelect
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
          options={[
            { value: "", label: "Semua Kategori" },
            { value: "MAPEL", label: "Mata Pelajaran" },
            { value: "OLIMPIADE", label: "Olimpiade" },
            { value: "TRYOUT", label: "Tryout" },
            { value: "TES", label: "Tes / Lainnya" },
          ]}
          value={filterKat}
          onChange={setFilterKat}
        />

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau mapel..."
            className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 pl-9 pr-3 text-sm font-medium outline-none focus:border-[#0d9488] focus:bg-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid min-h-52 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center">
          <FolderOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-[#0f172a]">Belum ada bank soal</p>
          <p className="mt-1 text-xs text-[#64748b]">
            Klik <b>Buat Bank Soal</b> untuk mulai menyusun atau mengimpor soal dari Word (.docx).
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm transition hover:border-[#0d9488]"
            >
              <div className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f766e]">
                      KELAS {b.tingkat}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                      {KATEGORI_LABEL[b.kategori]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBank(b)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-[#e11d48]"
                    title="Hapus bank soal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h2 className="mt-2.5 text-base font-extrabold text-[#0f172a]">{b.judul}</h2>
                <p className="text-xs font-semibold text-[#0d9488]">{b.mapel}</p>
                {b.deskripsi && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#64748b]">{b.deskripsi}</p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[#f1f5f9] bg-slate-50/60 px-4 py-3">
                <span className="text-xs font-bold text-[#334155]">
                  {b._count.questions} butir soal
                </span>
                <Link
                  href={`/admin/bank-soal/${b.id}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0d9488] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0f766e]"
                >
                  <span>Kelola Soal</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Buat Bank Soal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !creating && setShowNew(false)}
          />
          <form
            onSubmit={createBank}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <h2 className="text-base font-bold">Buat Bank Soal Baru</h2>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-6">
              {err && (
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-xs font-bold text-[#e11d48]">
                  {err}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Judul Bank Soal
                </label>
                <input
                  required
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  placeholder="Misal: ASWAJA Kelas X Semester Ganjil"
                  className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Mata Pelajaran
                  </label>
                  <input
                    required
                    value={form.mapel}
                    onChange={(e) => setForm({ ...form, mapel: e.target.value })}
                    placeholder="Misal: ASWAJA / FIQIH"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Kategori
                  </label>
                  <CustomSelect
                    buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
                    options={[
                      { value: "MAPEL", label: "Mata Pelajaran" },
                      { value: "OLIMPIADE", label: "Olimpiade" },
                      { value: "TRYOUT", label: "Tryout" },
                      { value: "TES", label: "Tes / Lainnya" },
                    ]}
                    value={form.kategori}
                    onChange={(val) =>
                      setForm({ ...form, kategori: val as Bank["kategori"] })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Tingkat Kelas
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["X", "XI", "XII"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, tingkat: t })}
                      className={`h-10 rounded-xl border text-xs font-bold transition ${
                        form.tingkat === t
                          ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-2 ring-[#0d9488]/20"
                          : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Kelas {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Deskripsi (Opsional)
                </label>
                <input
                  value={form.deskripsi}
                  onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                  placeholder="Catatan singkat materi / kisi-kisi"
                  className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-medium outline-none focus:border-[#0d9488] focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowNew(false)}
                  className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-10 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-60"
                >
                  {creating ? "Menyimpan..." : "Simpan Bank Soal"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
