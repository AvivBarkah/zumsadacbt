"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GraduationCap, Search, Upload, UserCheck, UserPlus, Users } from "lucide-react";

type S = {
  id: string;
  nama: string;
  ruangKelas: string;
  noAbsen: number;
  jurusan: string;
  isManual: boolean;
};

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
    }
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
  const pesertaAsas = siswa.filter((s) => /^XI(I)?-/.test(s.ruangKelas)).length;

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

        <div>
          <input
            ref={file}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => file.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-[0_4px_12px_rgba(13,148,136,0.3)] transition active:scale-[0.99] disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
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
          { label: "Peserta ASAS (XI & XII)", value: pesertaAsas, icon: GraduationCap, bg: "bg-[#ecfdf5] text-[#059669] border-[#a7f3d0]" },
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
        <div
          className="h-1 w-full"
          style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
        />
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
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-[#64748b]">
                    Tidak ada siswa yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
