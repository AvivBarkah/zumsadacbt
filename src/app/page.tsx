"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Combobox from "../components/Combobox";

type Siswa = { id: string; nama: string; noAbsen: number; jurusan: string };
type ExamInfo = { tingkat: string; judul: string };

function useLiveClock() {
  const [clock, setClock] = useState({ time: "--:--:--", date: "" });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock({
        time: now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        date: now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      });
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return clock;
}

function KopCard() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-white shadow-lg shadow-black/20">
      {!imgError ? (
        <div className="bg-white px-2.5 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kop.jpg"
            alt="Kop SMKS Nahdlatul Ulama 2 Kedungpring"
            onError={() => setImgError(true)}
            className="mx-auto h-auto max-h-24 w-full object-contain"
          />
        </div>
      ) : (
        <div className="flex items-center gap-3.5 bg-white px-4 py-3 text-slate-900">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d9488] to-[#0f766e] text-sm font-extrabold text-white shadow-sm">
            NU
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f766e]">
              Lembaga Pendidikan Ma&apos;arif NU
            </p>
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              SMKS NU 2 KEDUNGPRING
            </p>
            <p className="truncate text-[11px] text-slate-500">
              SMKS Nahdlatul Ulama 2 Kedungpring &middot; Lamongan
            </p>
          </div>
        </div>
      )}
      <div
        className="px-4 py-2 text-center text-white"
        style={{ background: "linear-gradient(90deg, #0f766e, #0d9488, #0f766e)" }}
      >
        <p className="text-[11px] font-bold tracking-wide sm:text-xs">
          ASESMEN SUMATIF AKHIR SEMESTER (ASAS) GANJIL
        </p>
        <p className="text-[10px] text-teal-100 sm:text-[11px]">
          Tahun Pelajaran 2026/2027
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const clock = useLiveClock();
  const [kelas, setKelas] = useState<string[]>([]);
  const [exams, setExams] = useState<ExamInfo[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [tingkat, setTingkat] = useState<"" | "XI" | "XII">("");
  const [k, setK] = useState("");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loadingSiswa, setLoadingSiswa] = useState(false);
  const [sid, setSid] = useState("");
  const [manual, setManual] = useState(false);
  const [m, setM] = useState({ nama: "", ruangKelas: "", jurusan: "" });
  const [nomor, setNomor] = useState("");
  const [konfirm, setKonfirm] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/kelas")
      .then((r) => r.json())
      .then((d) => {
        setKelas(d.kelas || []);
        setExams(d.exams || []);
      })
      .finally(() => setLoadingInit(false));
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
      kelas
        .filter((x) => !tingkat || x.startsWith(tingkat + "-") || x === tingkat)
        .map((x) => ({
          value: x,
          label: `Ruang ${x}`,
          badge: x.startsWith("XII") ? "XII" : "XI",
        })),
    [kelas, tingkat]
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

  const step0Done = Boolean(tingkat);
  const step1Done = manual ? Boolean(m.ruangKelas) : Boolean(k);
  const step2Done = manual
    ? m.nama.trim().length > 2 && m.jurusan.trim().length > 0
    : Boolean(pilih);
  const step3Done = nomor.trim().length > 0;

  const canSubmit = step0Done && step1Done && step2Done && step3Done && exams.length > 0 && !loadingInit;

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (canSubmit) {
      setErr("");
      setAcknowledged(false);
      setKonfirm(true);
    }
  }

  async function mulai() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/mulai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          manual
            ? { manual: m, nomorPeserta: nomor, acknowledged }
            : { studentId: sid, nomorPeserta: nomor, acknowledged }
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

  const inputBase =
    "w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-3 text-base sm:text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-all duration-150 hover:border-slate-300 hover:bg-white focus:border-[#0d9488] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15";

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] lg:grid lg:grid-cols-12">
      {/* PANEL KIRI: Identitas Sekolah, Kop, Jam WIB & Ujian Aktif */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#042f2e] via-[#0a3f3e] to-[#042423] px-4 py-5 text-white sm:px-8 lg:col-span-5 lg:min-h-screen lg:px-10 lg:py-9">
        {/* Dekorasi Mesh & Pola Grid Halus */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
        </div>

        <div className="relative z-10">
          <KopCard />

          {/* Headline & Jam Digital (Desktop) */}
          <div className="mt-7 hidden lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold text-teal-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>CBT ASAS Ganjil &middot; Pengawasan Aktif</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
              Selamat Menempuh{" "}
              <span className="bg-gradient-to-r from-teal-200 via-emerald-200 to-amber-200 bg-clip-text text-transparent">
                Ujian Akhir Semester.
              </span>
            </h1>

            <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 backdrop-blur-md">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-200/80">
                  Waktu Server
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums tracking-wider text-white">
                  {clock.time}
                  <span className="ml-1.5 text-xs font-semibold text-teal-300">WIB</span>
                </p>
              </div>
              <p className="max-w-[140px] text-right text-xs leading-snug text-teal-100/80">
                {clock.date}
              </p>
            </div>
          </div>

          {/* Daftar Ujian Aktif */}
          <div className="mt-4 lg:mt-7">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-widest text-teal-200/80">
                Ujian Aktif Saat Ini
              </p>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-teal-200 lg:hidden">
                {clock.time} WIB
              </span>
            </div>

            {loadingInit ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 text-xs text-teal-100">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/20 border-t-teal-300" />
                <span>Memuat jadwal ujian aktif...</span>
              </div>
            ) : exams.length > 0 ? (
              <div className="space-y-2">
                {exams.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-md"
                  >
                    <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-400/20 text-xs font-extrabold text-teal-200 ring-1 ring-teal-300/25">
                      {ex.tingkat}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white sm:text-sm">
                        {ex.judul}
                      </p>
                      <p className="text-[11px] text-emerald-300">
                        ● Sesi dibuka untuk peserta
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-3 text-xs text-amber-100">
                <svg className="h-4 w-4 shrink-0 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                <span>Belum ada ujian yang diaktifkan oleh panitia.</span>
              </div>
            )}
          </div>
        </div>

        {/* Tata Tertib Singkat (Desktop) */}
        <div className="relative z-10 mt-8 hidden space-y-3 border-t border-white/10 pt-5 lg:block">
          <div className="space-y-2 text-xs text-teal-100/80">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-400/20 text-[10px] font-bold text-teal-200">
                ✓
              </span>
              <span>
                Perpindahan aplikasi atau halaman selama ujian akan tercatat otomatis oleh sistem.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-400/20 text-[10px] font-bold text-teal-200">
                ✓
              </span>
              <span>
                Gunakan nomor peserta yang tertera pada kartu ujian ASAS Ganjil.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 text-[11px] text-teal-200/60">
            <span className="inline-flex items-center gap-1.5 text-teal-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Server CBT SMKS NU 2 Kedungpring
            </span>
            <span>ASAS 2026/2027</span>
          </div>
        </div>
      </aside>

      {/* PANEL KANAN: Form Login Peserta */}
      <main className="relative flex flex-col justify-center px-4 py-6 sm:px-8 lg:col-span-7 lg:min-h-screen lg:px-14 xl:px-20">
        <div className="mx-auto w-full max-w-lg">
          <div className="overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
            {/* Garis Aksen Teal */}
            <div
              className="h-1.5 w-full"
              style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
            />

            <div className="p-5 sm:p-8">
              {/* Header Form */}
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tracking-wider text-white shadow-sm"
                    style={{ background: "linear-gradient(135deg, #0d9488, #0f766e)" }}
                  >
                    CBT
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight text-[#0f172a] sm:text-xl">
                      Identitas Peserta Ujian
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      Pilih kelas dan nama Anda, lalu masukkan nomor peserta
                    </p>
                  </div>
                </div>

                {/* Progress Stepper 4 Langkah */}
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { num: 1, label: "Tingkat", done: step0Done },
                    { num: 2, label: "Ruang", done: step1Done },
                    { num: 3, label: "Nama", done: step2Done },
                    { num: 4, label: "No. Peserta", done: step3Done },
                  ].map((step) => (
                    <div
                      key={step.num}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 transition-all ${
                        step.done
                          ? "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]"
                          : "border-slate-100 bg-slate-50/70 text-slate-400"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                          step.done ? "bg-[#0d9488] text-white" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {step.done ? "✓" : step.num}
                      </span>
                      <span className="truncate text-[11px] font-semibold">{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-4">
                {/* 1. PILIH TINGKAT (XI / XII) */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Tingkat Kelas
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["XI", "XII"] as const).map((t) => {
                      const active = tingkat === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setTingkat(t);
                            setK("");
                            setSid("");
                            setM((prev) => ({ ...prev, ruangKelas: "" }));
                          }}
                          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${
                            active
                              ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-2 ring-[#0d9488]/20"
                              : "border-slate-200/90 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-7 items-center justify-center rounded-md text-xs font-extrabold ${
                              active ? "bg-[#0d9488] text-white" : "bg-slate-200/80 text-slate-600"
                            }`}
                          >
                            {t}
                          </span>
                          <span>Kelas {t}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. RUANG KELAS */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Ruang Kelas
                  </label>
                  <Combobox
                    options={kelasOptions}
                    value={manual ? m.ruangKelas : k}
                    disabled={!tingkat}
                    onChange={(val) =>
                      manual ? setM({ ...m, ruangKelas: val }) : setK(val)
                    }
                    placeholder={
                      tingkat
                        ? `Pilih ruang kelas ${tingkat}...`
                        : "Pilih tingkat (XI / XII) terlebih dahulu"
                    }
                    searchPlaceholder={`Cari ruang (misal: ${tingkat || "XI"}-A, ${tingkat || "XI"}-B)...`}
                  />
                </div>

                {/* 2. NAMA LENGKAP ATAU INPUT MANUAL */}
                {!manual ? (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Nama Lengkap
                      </label>
                      <button
                        type="button"
                        onClick={() => setManual(true)}
                        className="rounded-lg px-2 py-0.5 text-xs font-semibold text-[#0d9488] transition hover:bg-[#f0fdfa]"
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

                    {/* Kartu Identitas Siswa Terpilih */}
                    {pilih && (
                      <div className="mt-3.5 overflow-hidden rounded-2xl border border-[#99f6e4] bg-gradient-to-r from-[#f0fdfa] via-white to-emerald-50/50 p-3.5 shadow-sm">
                        <div className="flex items-center gap-3.5">
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm"
                            style={{ background: "linear-gradient(135deg, #0d9488, #0f766e)" }}
                          >
                            {pilih.nama
                              .split(" ")
                              .slice(0, 2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-[#0f172a]">
                                {pilih.nama}
                              </p>
                              <svg className="h-4 w-4 shrink-0 text-[#0d9488]" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                              <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-[#0f766e] shadow-sm ring-1 ring-teal-200/80">
                                {k}
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 shadow-sm ring-1 ring-slate-200/70">
                                Absen {String(pilih.noAbsen).padStart(2, "0")}
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200/70">
                                {pilih.jurusan}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3.5 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                    <div className="flex items-center justify-between border-b border-amber-200/60 pb-2.5">
                      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        Input Data Manual
                      </span>
                      <button
                        type="button"
                        onClick={() => setManual(false)}
                        className="text-xs font-semibold text-[#0d9488] hover:underline"
                      >
                        ← Kembali ke daftar
                      </button>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Nama Lengkap
                      </label>
                      <input
                        className={inputBase}
                        placeholder="Masukkan nama lengkap Anda"
                        value={m.nama}
                        onChange={(e) => setM({ ...m, nama: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Jurusan
                      </label>
                      <select
                        className={inputBase}
                        value={m.jurusan}
                        onChange={(e) => setM({ ...m, jurusan: e.target.value })}
                      >
                        <option value="">-- Pilih --</option>
                        {["TSM", "TKR", "TKJ", "BISDIG", "DKV", "DPB"].map((j) => (
                          <option key={j} value={j}>{j}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* 3. NOMOR PESERTA */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Nomor Peserta
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
                      </svg>
                    </span>
                    <input
                      className={`${inputBase} pl-10 font-mono tracking-wider`}
                      value={nomor}
                      onChange={(e) => setNomor(e.target.value)}
                      placeholder="Masukkan nomor sesuai kartu ujian"
                    />
                  </div>
                </div>

                {err && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-3 text-xs font-medium text-[#e11d48]">
                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#e11d48]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{err}</span>
                  </div>
                )}

                {/* Tombol Mulai Ujian */}
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="group mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition-all duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                  style={
                    canSubmit
                      ? { background: "linear-gradient(135deg, #0d9488, #14b8a6)" }
                      : undefined
                  }
                >
                  <span>Mulai Ujian</span>
                  <svg
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-disabled:translate-x-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              </form>
            </div>
          </div>

          {/* Catatan Pengawasan (Mobile) */}
          <div className="mt-4 flex items-center justify-center gap-2 px-2 text-center text-xs text-[#64748b] lg:hidden">
            <svg className="h-4 w-4 shrink-0 text-[#0d9488]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>
              Perpindahan aplikasi atau halaman selama ujian akan tercatat otomatis oleh sistem.
            </span>
          </div>
        </div>
      </main>

      {/* MODAL KONFIRMASI IDENTITAS */}
      {konfirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => !busy && setKonfirm(false)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="px-6 py-5 text-white"
              style={{ background: "linear-gradient(135deg, #042f2e, #0d9488)" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                    ASAS Ganjil 2026/2027
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold">Konfirmasi Identitas</h2>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-teal-200">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="divide-y divide-dashed divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-1 text-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-xs text-slate-500">Nama Peserta</span>
                  <span className="text-right font-bold text-[#0f172a]">
                    {manual ? m.nama : pilih?.nama}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-xs text-slate-500">Kelas / Absen</span>
                  <span className="font-semibold text-slate-800">
                    {manual ? m.ruangKelas : k} &middot; No. {manual ? "Ditetapkan otomatis" : String(pilih?.noAbsen).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-xs text-slate-500">Jurusan</span>
                  <span className="font-semibold text-slate-800">
                    {manual ? m.jurusan : pilih?.jurusan}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-xs text-slate-500">No. Peserta</span>
                  <span className="rounded-lg bg-[#f0fdfa] px-2.5 py-1 font-mono text-xs font-bold text-[#0f766e] ring-1 ring-teal-200/80">
                    {nomor.trim()}
                  </span>
                </div>
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0d9488]"
                />
                <span>
                  Saya memastikan bahwa nama, kelas, nomor absen, jurusan, dan nomor peserta di atas benar-benar milik saya sendiri.
                </span>
              </label>

              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <svg className="h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                  Waktu ujian langsung berjalan setelah Anda menekan <b>Ya, Mulai</b>.
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setKonfirm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Periksa Lagi
                </button>
                <button
                  type="button"
                  disabled={busy || !acknowledged}
                  onClick={mulai}
                  className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
                >
                  {busy && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  <span>{busy ? "Memuat..." : "Ya, Mulai"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
