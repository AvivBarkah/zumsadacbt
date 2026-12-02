"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GraduationCap, Pencil, Plus, Search, Trash2, Upload, UserCheck, UserPlus, Users, X } from "lucide-react";

type S = {
  id: string;
  nama: string;
  ruangKelas: string;
  noAbsen: number;
  jurusan: string;
  jenisKelamin?: string | null;
  isManual: boolean;
};

const JURUSAN_DEFAULT = ["TKR", "TSM", "TKJ", "BISDIG", "DKV", "DPB"] as const;

export default function DataSiswa() {
  const [siswa, setSiswa] = useState<S[]>([]);
  const [kelas, setKelas] = useState<string[]>([]);
  const [k, setK] = useState("");
  const [jurusan, setJurusan] = useState("");
  const [onlyManual, setOnlyManual] = useState(false);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingStudent, setSavingStudent] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    nama: "",
    ruangKelas: "",
    noAbsen: "1",
    jurusan: "TKJ",
    jenisKelamin: "",
  });
  const file = useRef<HTMLInputElement>(null);

  const load = () =>
    fetch("/api/admin/siswa" + (k ? `?kelas=${encodeURIComponent(k)}` : ""))
      .then((r) => r.json())
      .then((d) => {
        setSiswa(d.siswa || []);
        setKelas(d.kelas || []);
      });

  useEffect(() => {
    load();
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps

  async function upload(f: File) {
    setMsg("");
    setErr("");
    setUploading(true);
    try {
      const r = await fetch("/api/admin/siswa", { method: "POST", body: await f.text() });
      const d = await r.json();
      if (r.ok) {
        setMsg(`Dibaca ${d.dibaca} baris, ${d.ditambah} siswa baru ditambahkan (sisanya sudah ada).`);
      } else {
        setErr(d.error || "Gagal membaca file CSV");
      }
      load();
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  }

  function openAdd() {
    setEditId(null);
    setForm({ nama: "", ruangKelas: k || "", noAbsen: "1", jurusan: "TKJ", jenisKelamin: "" });
    setModalOpen(true);
  }

  function openEdit(s: S) {
    setEditId(s.id);
    setForm({
      nama: s.nama,
      ruangKelas: s.ruangKelas,
      noAbsen: String(s.noAbsen),
      jurusan: s.jurusan,
      jenisKelamin: s.jenisKelamin || "",
    });
    setModalOpen(true);
  }

  async function saveStudent(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSavingStudent(true);
    try {
      const r = await fetch("/api/admin/siswa", {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editId ? { id: editId } : {}),
          nama: form.nama,
          ruangKelas: form.ruangKelas,
          noAbsen: Number(form.noAbsen) || 1,
          jurusan: form.jurusan,
          jenisKelamin: form.jenisKelamin || null,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal menyimpan data siswa");
        return;
      }
      setModalOpen(false);
      setMsg(editId ? "Data siswa berhasil diperbarui." : "Siswa baru berhasil ditambahkan.");
      load();
    } finally {
      setSavingStudent(false);
    }
  }

  async function deleteStudent(s: S) {
    if (!window.confirm(`Hapus siswa "${s.nama}" (${s.ruangKelas})? Riwayat ujian siswa ini juga akan terhapus.`)) {
      return;
    }
    setMsg("");
    setErr("");
    const r = await fetch(`/api/admin/siswa?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setErr(d.error || "Gagal menghapus siswa");
      return;
    }
    setMsg(`Siswa "${s.nama}" berhasil dihapus.`);
    load();
  }

  const jurusanList = useMemo(
    () => Array.from(new Set(siswa.map((s) => s.jurusan))).sort(),
    [siswa]
  );

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return siswa.filter((s) => {
      if (onlyManual && !s.isManual) return false;
      if (jurusan && s.jurusan !== jurusan) return false;
      if (q && !s.nama.toLowerCase().includes(q) && !s.ruangKelas.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [siswa, onlyManual, jurusan, search]);

  const manualCount = siswa.filter((s) => s.isManual).length;
  const pesertaAsas = siswa.filter((s) => /^X(I{1,2})?-/.test(s.ruangKelas)).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Master Data</p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Siswa & Kelas
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b]">
            Kelola daftar peserta ujian dan impor data siswa dari CSV UTF-8.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={file}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#0d9488] bg-white px-4 text-xs font-bold text-[#0f766e] shadow-sm transition hover:bg-[#f0fdfa] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Siswa</span>
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => file.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.99] disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            <span>{uploading ? "Mengimpor..." : "Impor CSV Siswa"}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Total Siswa", value: siswa.length, icon: Users, bg: "bg-[#f0fdfa] text-[#0f766e] border-[#ccfbf1]" },
          { label: "Peserta Kelas (X, XI, XII)", value: pesertaAsas, icon: GraduationCap, bg: "bg-[#ecfdf5] text-[#059669] border-[#a7f3d0]" },
          { label: "Pendaftar Manual", value: manualCount, icon: UserPlus, bg: "bg-[#fffbeb] text-[#d97706] border-[#fde68a]" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#64748b]">{kpi.label}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-xl border ${kpi.bg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#0f172a]">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {(msg || err) && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            err
              ? "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]"
              : "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]"
          }`}
        >
          {err || msg}
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="grid gap-2 lg:grid-cols-[160px_160px_minmax(220px,1fr)_auto]">
          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={k}
            onChange={(e) => setK(e.target.value)}
          >
            <option value="">Semua kelas</option>
            {kelas.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={jurusan}
            onChange={(e) => setJurusan(e.target.value)}
          >
            <option value="">Semua jurusan</option>
            {jurusanList.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama siswa..."
              className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 pl-9 pr-3 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            />
          </div>

          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] px-3 text-xs font-bold text-[#0f172a] hover:bg-[#f0fdfa]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#0d9488]"
              checked={onlyManual}
              onChange={(e) => setOnlyManual(e.target.checked)}
            />
            Daftar manual saja
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="h-1 w-full bg-[#0d9488]" />
        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-4 py-3 text-xs">
          <span className="font-bold text-[#0f172a]">{list.length} siswa ditampilkan</span>
          <span className="hidden text-[#64748b] sm:inline">
            Kolom CSV: no_absen, nama, jenis_kelamin, jurusan, ruang_kelas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[10.5px] font-bold uppercase tracking-wider text-[#64748b]">
              <tr>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-3 py-3">Absen</th>
                <th className="px-3 py-3">Nama Lengkap</th>
                <th className="px-3 py-3">Jurusan</th>
                <th className="px-3 py-3">Sumber</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {list.map((s) => (
                <tr key={s.id} className="transition hover:bg-[#f0fdfa]/40">
                  <td className="px-4 py-2.5 font-bold text-[#0f172a]">{s.ruangKelas}</td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-[#64748b]">
                    {String(s.noAbsen).padStart(2, "0")}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-[#0f172a]">{s.nama}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-md bg-[#f0fdfa] px-2 py-0.5 text-[11px] font-bold text-[#0f766e]">
                      {s.jurusan}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {s.isManual ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 text-[10.5px] font-bold text-[#d97706]">
                        <UserPlus className="h-3 w-3" /> Manual
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                        <UserCheck className="h-3.5 w-3.5" /> CSV
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2 text-[11px] font-bold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0f766e]"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStudent(s)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-2 text-[11px] font-bold text-[#e11d48] hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#64748b]">
                    Tidak ada siswa yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !savingStudent && setModalOpen(false)}
          />
          <form
            onSubmit={saveStudent}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <h2 className="text-base font-bold">
                {editId ? "Edit Data Siswa" : "Tambah Siswa Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-6">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Misal: Ahmad Fauzan"
                  className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Ruang Kelas
                  </label>
                  <input
                    required
                    value={form.ruangKelas}
                    onChange={(e) => setForm({ ...form, ruangKelas: e.target.value })}
                    placeholder="Misal: X-A / XII-B"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    No. Absen
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={999}
                    value={form.noAbsen}
                    onChange={(e) => setForm({ ...form, noAbsen: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Jurusan
                  </label>
                  <select
                    value={form.jurusan}
                    onChange={(e) => setForm({ ...form, jurusan: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                  >
                    {JURUSAN_DEFAULT.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-[#0d9488] focus:bg-white"
                  >
                    <option value="">- Opsional -</option>
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingStudent}
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="h-10 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-60"
                >
                  {savingStudent ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
