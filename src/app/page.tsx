"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Kop from "../components/Kop";

type Siswa = { id: string; nama: string; noAbsen: number; jurusan: string };

export default function Home() {
  const router = useRouter();
  const [kelas, setKelas] = useState<string[]>([]);
  const [exams, setExams] = useState<{ tingkat: string; judul: string }[]>([]);
  const [k, setK] = useState("");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [sid, setSid] = useState("");
  const [manual, setManual] = useState(false);
  const [m, setM] = useState({ nama: "", ruangKelas: "", noAbsen: "", jurusan: "" });
  const [nomor, setNomor] = useState("");
  const [konfirm, setKonfirm] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/kelas").then((r) => r.json()).then((d) => {
      setKelas(d.kelas || []);
      setExams(d.exams || []);
    });
  }, []);
  useEffect(() => {
    setSid("");
    if (!k) return setSiswa([]);
    fetch("/api/siswa?kelas=" + encodeURIComponent(k))
      .then((r) => r.json())
      .then((d) => setSiswa(d.siswa || []));
  }, [k]);

  const pilih = siswa.find((s) => s.id === sid);
  const siap = nomor.trim() && (manual
    ? m.nama.trim().length > 2 && m.ruangKelas && m.noAbsen && m.jurusan.trim()
    : !!pilih);

  async function mulai() {
    setBusy(true);
    setErr("");
    const res = await fetch("/api/mulai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        manual
          ? { manual: m, nomorPeserta: nomor }
          : { studentId: sid, nomorPeserta: nomor }
      ),
    });
    const d = await res.json();
    if (!res.ok) {
      setBusy(false);
      setKonfirm(false);
      return setErr(d.error || "Gagal memulai ujian");
    }
    router.push("/ujian");
  }

  return (
    <main>
      <Kop />
      <div className="mx-auto max-w-xl p-4">
        <div className="card mt-4 space-y-4">
          <h1 className="text-xl font-bold">Identitas Peserta</h1>
          {exams.length === 0 && (
            <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">
              Belum ada ujian yang diaktifkan. Mohon menunggu arahan pengawas.
            </p>
          )}
          <div>
            <label className="label">Kelas</label>
            <select className="input" value={manual ? m.ruangKelas : k}
              onChange={(e) => (manual ? setM({ ...m, ruangKelas: e.target.value }) : setK(e.target.value))}>
              <option value="">-- Pilih kelas --</option>
              {kelas.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>

          {!manual ? (
            <>
              <div>
                <label className="label">Nama</label>
                <select className="input" value={sid} disabled={!k} onChange={(e) => setSid(e.target.value)}>
                  <option value="">{k ? "-- Pilih nama --" : "Pilih kelas dulu"}</option>
                  {siswa.map((s) => (
                    <option key={s.id} value={s.id}>{s.noAbsen}. {s.nama}</option>
                  ))}
                </select>
              </div>
              {pilih && (
                <div className="rounded-lg bg-nu-light p-3 text-sm">
                  No. Absen <b>{pilih.noAbsen}</b> · Jurusan <b>{pilih.jurusan}</b>
                </div>
              )}
              <button className="text-sm text-nu underline" onClick={() => setManual(true)}>
                Nama saya tidak ada di daftar
              </button>
            </>
          ) : (
            <>
              <div>
                <label className="label">Nama Lengkap</label>
                <input className="input" value={m.nama} onChange={(e) => setM({ ...m, nama: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">No. Absen</label>
                  <input className="input" inputMode="numeric" value={m.noAbsen} onChange={(e) => setM({ ...m, noAbsen: e.target.value.replace(/\D/g, "") })} />
                </div>
                <div>
                  <label className="label">Jurusan</label>
                  <select className="input" value={m.jurusan} onChange={(e) => setM({ ...m, jurusan: e.target.value })}>
                    <option value="">-- Pilih --</option>
                    {["TSM", "TKR", "TKJ", "BISDIG", "DKV", "DPB"].map((j) => <option key={j}>{j}</option>)}
                  </select>
                </div>
              </div>
              <button className="text-sm text-nu underline" onClick={() => setManual(false)}>
                Kembali ke daftar nama
              </button>
            </>
          )}

          <div>
            <label className="label">Nomor Peserta</label>
            <input className="input" value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder="Sesuai kartu ujian" />
          </div>

          {err && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button className="btn w-full" disabled={!siap || exams.length === 0} onClick={() => setKonfirm(true)}>
            Mulai Ujian
          </button>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          Selama ujian, perpindahan halaman/aplikasi akan tercatat dan dilaporkan kepada guru.
        </p>
      </div>

      {konfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-sm space-y-3">
            <h2 className="text-lg font-bold">Konfirmasi Identitas</h2>
            <p>
              Apakah benar Anda <b>{manual ? m.nama : pilih?.nama}</b>, kelas{" "}
              <b>{manual ? m.ruangKelas : k}</b>, No. Absen <b>{manual ? m.noAbsen : pilih?.noAbsen}</b>,
              No. Peserta <b>{nomor}</b>?
            </p>
            <p className="text-sm text-slate-500">Waktu ujian langsung berjalan setelah Anda menekan &quot;Ya, Mulai&quot;.</p>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setKonfirm(false)}>Periksa lagi</button>
              <button className="btn flex-1" disabled={busy} onClick={mulai}>{busy ? "Memuat..." : "Ya, Mulai"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
