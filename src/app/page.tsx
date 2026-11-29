"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Kop from "../components/Kop";
import Combobox from "../components/Combobox";

type Siswa = { id: string; nama: string; noAbsen: number; jurusan: string };

export default function Home() {
  const router = useRouter();
  const [kelas, setKelas] = useState<string[]>([]);
  const [exams, setExams] = useState<{ tingkat: string; judul: string }[]>([]);
  const [k, setK] = useState("");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loadingSiswa, setLoadingSiswa] = useState(false);
  const [sid, setSid] = useState("");
  const [manual, setManual] = useState(false);
  const [m, setM] = useState({ nama: "", ruangKelas: "", noAbsen: "", jurusan: "" });
  const [nomor, setNomor] = useState("");
  const [konfirm, setKonfirm] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/kelas")
      .then((r) => r.json())
      .then((d) => {
        setKelas(d.kelas || []);
        setExams(d.exams || []);
      });
  }, []);

  useEffect(() => {
    setSid("");
    if (!k) return setSiswa([]);
    setLoadingSiswa(true);
    fetch("/api/siswa?kelas=" + encodeURIComponent(k))
      .then((r) => r.json())
      .then((d) => setSiswa(d.siswa || []))
      .finally(() => setLoadingSiswa(false));
  }, [k]);

  const kelasOptions = useMemo(
    () =>
      kelas.map((x) => ({
        value: x,
        label: `Kelas ${x}`,
        badge: x.startsWith("XII") ? "XII" : "XI",
      })),
    [kelas]
  );

  const siswaOptions = useMemo(
    () =>
      siswa.map((s) => ({
        value: s.id,
        label: s.nama,
        badge: String(s.noAbsen).padStart(2, "0"),
        sub: `Jurusan ${s.jurusan}`,
      })),
    [siswa]
  );

  const pilih = siswa.find((s) => s.id === sid);
  const siap =
    nomor.trim().length > 0 &&
    (manual
      ? m.nama.trim().length > 2 && m.ruangKelas && m.noAbsen && m.jurusan.trim()
      : !!pilih);

  async function mulai() {
    setBusy(true);
    setErr("");
    try {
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
    } catch {
      setBusy(false);
      setKonfirm(false);
      setErr("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-12">
      <Kop />

      <div className="mx-auto max-w-lg px-4 pt-5">
        {/* Status Ujian Pill */}
        <div className="mb-4 flex justify-center">
          {exams.length > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span>Ujian Aktif: {exams.map((e) => e.judul).join(" · ")}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Belum ada ujian yang diaktifkan</span>
            </div>
          )}
        </div>

        {/* Main Login Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1.5 w-full bg-gradient-to-r from-teal-600 via-emerald-500 to-teal-600" />

          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white shadow-sm">
                CBT
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">Identitas Peserta Ujian</h1>
                <p className="text-xs text-slate-500">
                  Pilih kelas dan nama Anda, lalu masukkan nomor peserta
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Pilih Kelas Combobox */}
              <div>
                <label className="label">Kelas / Ruang</label>
                <Combobox
                  options={kelasOptions}
                  value={manual ? m.ruangKelas : k}
                  onChange={(val) =>
                    manual ? setM({ ...m, ruangKelas: val }) : setK(val)
                  }
                  placeholder="Pilih kelas Anda..."
                  searchPlaceholder="Cari kelas (misal: XI-A, XII-B)..."
                />
              </div>

              {!manual ? (
                <>
                  {/* Pilih Nama Combobox */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-semibold text-slate-700">
                        Nama Lengkap
                      </label>
                      <button
                        type="button"
                        onClick={() => setManual(true)}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Nama tidak ada?
                      </button>
                    </div>
                    <Combobox
                      options={siswaOptions}
                      value={sid}
                      onChange={setSid}
                      disabled={!k || loadingSiswa}
                      placeholder={
                        !k
                          ? "Pilih kelas terlebih dahulu"
                          : loadingSiswa
                          ? "Memuat daftar siswa..."
                          : "Cari atau pilih nama Anda..."
                      }
                      searchPlaceholder="Ketik nama atau no. absen..."
                      emptyText="Nama tidak ditemukan di kelas ini"
                    />
                  </div>

                  {/* Selected Student Preview Card */}
                  {pilih && (
                    <div className="flex items-center gap-3 rounded-xl border border-teal-200/80 bg-teal-50/70 p-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                        {pilih.nama.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {pilih.nama}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                          <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-teal-800 shadow-sm">
                            {k}
                          </span>
                          <span>&bull;</span>
                          <span>Absen {pilih.noAbsen}</span>
                          <span>&bull;</span>
                          <span className="font-semibold text-slate-700">{pilih.jurusan}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3.5 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-amber-800">
                      Input Data Manual
                    </span>
                    <button
                      type="button"
                      onClick={() => setManual(false)}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      ← Kembali ke daftar
                    </button>
                  </div>
                  <div>
                    <label className="label">Nama Lengkap</label>
                    <input
                      className="input"
                      placeholder="Masukkan nama lengkap Anda"
                      value={m.nama}
                      onChange={(e) => setM({ ...m, nama: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">No. Absen</label>
                      <input
                        className="input"
                        inputMode="numeric"
                        placeholder="01"
                        value={m.noAbsen}
                        onChange={(e) =>
                          setM({ ...m, noAbsen: e.target.value.replace(/\D/g, "") })
                        }
                      />
                    </div>
                    <div>
                      <label className="label">Jurusan</label>
                      <select
                        className="input"
                        value={m.jurusan}
                        onChange={(e) => setM({ ...m, jurusan: e.target.value })}
                      >
                        <option value="">-- Pilih --</option>
                        {["TSM", "TKR", "TKJ", "BISDIG", "DKV", "DPB"].map((j) => (
                          <option key={j}>{j}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Nomor Peserta */}
              <div>
                <label className="label">Nomor Peserta</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
                    </svg>
                  </span>
                  <input
                    className="input pl-10"
                    value={nomor}
                    onChange={(e) => setNomor(e.target.value)}
                    placeholder="Masukkan nomor sesuai kartu ujian"
                  />
                </div>
              </div>

              {err && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {err}
                </div>
              )}

              <button
                type="button"
                className="btn w-full py-3"
                disabled={!siap || exams.length === 0}
                onClick={() => setKonfirm(true)}
              >
                <span>Mulai Ujian</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-4 flex items-center justify-center gap-2 px-2 text-center text-xs text-slate-500">
          <svg className="h-4 w-4 shrink-0 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>
            Perpindahan aplikasi atau halaman selama ujian akan tercatat otomatis oleh sistem.
          </span>
        </div>
      </div>

      {/* Modal Konfirmasi Identitas */}
      {konfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => !busy && setKonfirm(false)}
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Konfirmasi Identitas</h2>
            <p className="mt-1 text-xs text-slate-500">
              Pastikan data berikut benar sebelum memulai ujian.
            </p>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Nama</span>
                <span className="text-right font-bold text-slate-900">
                  {manual ? m.nama : pilih?.nama}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kelas / Absen</span>
                <span className="font-semibold text-slate-800">
                  {manual ? m.ruangKelas : k} / No. {manual ? m.noAbsen : pilih?.noAbsen}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. Peserta</span>
                <span className="font-mono font-bold text-teal-700">{nomor}</span>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Waktu ujian langsung berjalan setelah Anda menekan <b>Ya, Mulai</b>.
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={busy}
                className="btn-ghost flex-1"
                onClick={() => setKonfirm(false)}
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn flex-1"
                onClick={mulai}
              >
                {busy ? "Memuat..." : "Ya, Mulai"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
