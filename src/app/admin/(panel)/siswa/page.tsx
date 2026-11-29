"use client";
import { useEffect, useRef, useState } from "react";

type S = { id: string; nama: string; ruangKelas: string; noAbsen: number; jurusan: string; isManual: boolean };

export default function DataSiswa() {
  const [siswa, setSiswa] = useState<S[]>([]);
  const [kelas, setKelas] = useState<string[]>([]);
  const [k, setK] = useState("");
  const [onlyManual, setOnlyManual] = useState(false);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/admin/siswa" + (k ? `?kelas=${encodeURIComponent(k)}` : "")).then((r) => r.json()).then((d) => { setSiswa(d.siswa || []); setKelas(d.kelas || []); });
  useEffect(() => { load(); }, [k]); // eslint-disable-line react-hooks/exhaustive-deps

  async function upload(f: File) {
    const r = await fetch("/api/admin/siswa", { method: "POST", body: await f.text() });
    const d = await r.json();
    setMsg(r.ok ? `Dibaca ${d.dibaca} baris, ${d.ditambah} siswa baru ditambahkan (sisanya sudah ada).` : d.error);
    load();
  }
  const list = onlyManual ? siswa.filter((s) => s.isManual) : siswa;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Data Siswa</h1>
      <div className="card flex flex-wrap items-center gap-3">
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <button className="btn" onClick={() => file.current?.click()}>Impor CSV</button>
        <span className="text-sm text-slate-500">Kolom: no_absen, nama, jenis_kelamin, jurusan, ruang_kelas (UTF-8). Data yang sudah ada tidak ditimpa.</span>
        {msg && <p className="w-full text-sm text-nu">{msg}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-auto" value={k} onChange={(e) => setK(e.target.value)}>
          <option value="">Semua kelas</option>
          {kelas.map((x) => <option key={x}>{x}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyManual} onChange={(e) => setOnlyManual(e.target.checked)} /> Hanya yang mendaftar manual</label>
        <span className="text-sm text-slate-500">{list.length} siswa</span>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left"><tr><th className="p-2">Kelas</th><th className="p-2">Abs</th><th className="p-2">Nama</th><th className="p-2">Jurusan</th><th className="p-2"></th></tr></thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-t"><td className="p-2">{s.ruangKelas}</td><td className="p-2">{s.noAbsen}</td><td className="p-2">{s.nama}</td><td className="p-2">{s.jurusan}</td>
                <td className="p-2">{s.isManual && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">manual</span>}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
