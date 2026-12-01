"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Combobox from "../components/Combobox";
import { UserPlus, X } from "lucide-react";

type Siswa = { id: string; nama: string; noAbsen: number; jurusan: string; jenisKelamin?: string | null };
type ExamInfo = { id: string; tingkat: string; judul: string };
type DeviceSession =
  | { status: "NONE" }
  | {
    status: "ACTIVE" | "FINISHED";
    submissionId: string;
    examJudul: string;
    nama: string;
    ruangKelas: string;
    jurusan: string;
    nomorPeserta: string;
    mulai: string;
    selesai: string | null;
    swapCount: number;
    canSwap: boolean;
    terjawab: number;
    total: number;
  };
type ConflictInfo = {
  submissionId: string;
  mulai: string;
  swapCount: number;
  canSwap: boolean;
  pgAnswered: number;
  isianAnswered: number;
};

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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-sm font-extrabold text-white shadow-sm">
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
      <div className="bg-[#0d9488] px-4 py-2 text-center text-white">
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
  const [tingkat, setTingkat] = useState<"XI" | "XII">("XI");
  const [k, setK] = useState("");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loadingSiswa, setLoadingSiswa] = useState(false);
  const [sid, setSid] = useState("");
  const [manual, setManual] = useState(false);
  const [m, setM] = useState({ nama: "", ruangKelas: "", jurusan: "" });
  const [selectedExamId, setSelectedExamId] = useState("");
  const [konfirm, setKonfirm] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [sesi, setSesi] = useState<DeviceSession | null>(null);
  const [sesiBusy, setSesiBusy] = useState(false);
  const [sesiErr, setSesiErr] = useState("");
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [swapCodeOut, setSwapCodeOut] = useState<{ code: string; expiresAt: string } | null>(null);
  const [swapBusy, setSwapBusy] = useState(false);
  const [swapErr, setSwapErr] = useState("");
  const [showSwapSheet, setShowSwapSheet] = useState(false);
  const [swapInput, setSwapInput] = useState("");
  const [manualInfo, setManualInfo] = useState(false);
  const [noExamModal, setNoExamModal] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/kelas").then((r) => r.json()),
      fetch("/api/sesi-perangkat").then((r) => r.json()).catch(() => ({ status: "NONE" })),
    ])
      .then(([d, s]) => {
        setKelas(d.kelas || []);
        setExams(d.exams || []);
        setSesi(s || { status: "NONE" });
      })
      .finally(() => setLoadingInit(false));
  }, []);

  const siswaCacheRef = useRef<Record<string, Siswa[]>>({});

  useEffect(() => {
    setSid("");
    if (!k) return setSiswa([]);
    const cached = siswaCacheRef.current[k];
    if (cached) {
      setSiswa(cached);
      return;
    }
    setLoadingSiswa(true);
    fetch("/api/siswa?kelas=" + encodeURIComponent(k))
      .then((r) => r.json())
      .then((d) => {
        const list = d.siswa || [];
        siswaCacheRef.current[k] = list;
        setSiswa(list);
      })
      .finally(() => setLoadingSiswa(false));
  }, [k]);

  const anySheetOpen = konfirm || Boolean(conflict) || showSwapSheet || manualInfo || noExamModal;
  useEffect(() => {
    if (!anySheetOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [anySheetOpen]);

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
        tag:
          s.jenisKelamin === "L"
            ? ({ text: "L", tone: "sky" } as const)
            : s.jenisKelamin === "P"
            ? ({ text: "P", tone: "rose" } as const)
            : undefined,
      })),
    [siswa]
  );

  const pilih = siswa.find((s) => s.id === sid);

  const examsForTingkat = useMemo(
    () => exams.filter((e) => e.tingkat === tingkat),
    [exams, tingkat]
  );
  const effectiveExamId =
    examsForTingkat.length === 1
      ? examsForTingkat[0].id
      : examsForTingkat.some((e) => e.id === selectedExamId)
        ? selectedExamId
        : "";
  const activeExam = examsForTingkat.find((e) => e.id === effectiveExamId) || null;

  const step0Done = Boolean(tingkat);
  const step1Done = manual ? Boolean(m.ruangKelas) : Boolean(k);
  const step2Done = manual
    ? m.nama.trim().length > 2 && m.jurusan.trim().length > 0
    : Boolean(pilih);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loadingInit) return;
    if (!step0Done || !step1Done || !step2Done) {
      setErr("Lengkapi Tingkat, Ruang Kelas, dan Nama terlebih dahulu.");
      return;
    }
    if (examsForTingkat.length === 0) {
      setErr("");
      setNoExamModal(true);
      return;
    }
    if (examsForTingkat.length > 1 && !effectiveExamId) {
      setErr("Pilih Mata Pelajaran / Ujian terlebih dahulu.");
      return;
    }
    setErr("");
    setAcknowledged(false);
    setKonfirm(true);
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
            ? { manual: m, examId: effectiveExamId, acknowledged }
            : { studentId: sid, examId: effectiveExamId, acknowledged }
        ),
      });
      const d = await res.json();
      if (!res.ok) {
        setBusy(false);
        setKonfirm(false);
        if (d.code === "CONFLICT_DEVICE" && d.conflict) {
          setSwapCodeOut(null);
          setSwapErr("");
          setConflict(d.conflict);
          return;
        }
        return setErr(d.error || "Gagal memulai ujian");
      }
      router.push("/ujian");
    } catch {
      setBusy(false);
      setKonfirm(false);
      setErr("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    }
  }

  async function lanjutkanUjian() {
    setSesiBusy(true);
    setSesiErr("");
    try {
      const res = await fetch("/api/lanjutkan", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setSesiBusy(false);
        if (d.selesai) {
          const fresh = await fetch("/api/sesi-perangkat").then((r) => r.json()).catch(() => null);
          if (fresh) setSesi(fresh);
          return;
        }
        return setSesiErr(d.error || "Gagal melanjutkan ujian.");
      }
      router.push("/ujian");
    } catch {
      setSesiBusy(false);
      setSesiErr("Gagal terhubung ke server.");
    }
  }

  function lihatBuktiSelesai() {
    if (!sesi || sesi.status !== "FINISHED") return;
    try {
      sessionStorage.setItem(
        "cbt_receipt",
        JSON.stringify({
          nama: sesi.nama,
          kelas: sesi.ruangKelas,
          judul: sesi.examJudul,
          terjawab: sesi.terjawab,
          total: sesi.total,
          waktu: sesi.selesai
            ? new Date(sesi.selesai).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
            : "--:--",
        })
      );
    } catch { }
    router.push("/selesai");
  }

  async function mintaKodeTukar() {
    if (!conflict) return;
    setSwapBusy(true);
    setSwapErr("");
    try {
      const res = await fetch("/api/tukar-perangkat/minta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: conflict.submissionId }),
      });
      const d = await res.json();
      setSwapBusy(false);
      if (!res.ok) return setSwapErr(d.error || "Gagal membuat kode tukar.");
      setSwapCodeOut({ code: d.code, expiresAt: d.expiresAt });
    } catch {
      setSwapBusy(false);
      setSwapErr("Gagal terhubung ke server.");
    }
  }

  async function masukSetelahTukar() {
    setSwapBusy(true);
    setSwapErr("");
    try {
      const res = await fetch("/api/lanjutkan", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setSwapBusy(false);
        return setSwapErr(d.error || "Perangkat lama belum mengonfirmasi kode.");
      }
      router.push("/ujian");
    } catch {
      setSwapBusy(false);
      setSwapErr("Gagal terhubung ke server.");
    }
  }

  async function konfirmasiLepasPerangkat(e: React.FormEvent) {
    e.preventDefault();
    setSwapBusy(true);
    setSwapErr("");
    try {
      const res = await fetch("/api/tukar-perangkat/konfirmasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: swapInput.trim() }),
      });
      const d = await res.json();
      setSwapBusy(false);
      if (!res.ok) return setSwapErr(d.error || "Kode tidak valid.");
      setShowSwapSheet(false);
      setSwapInput("");
      setSesiErr("");
      setSesi({ status: "NONE" });
    } catch {
      setSwapBusy(false);
      setSwapErr("Gagal terhubung ke server.");
    }
  }

  const inputBase =
    "w-full rounded-xl border-2 border-[#0d9488]/50 bg-white px-3.5 h-[46px] text-base sm:text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-all duration-150 hover:border-[#0d9488]/80 focus:border-[#0d9488] focus:outline-none focus:ring-4 focus:ring-[#0d9488]/20";

  return (
    <div className="relative min-h-screen bg-[#f8fafc] text-[#0f172a] lg:grid lg:grid-cols-12">
      {/* Latar gradasi soft di atas & bawah mobile yang memudar transparan */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(13, 148, 136, 0.22) 0%, rgba(20, 184, 166, 0.09) 55%, rgba(248, 250, 252, 0) 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 lg:hidden"
        style={{
          background:
            "linear-gradient(0deg, rgba(13, 148, 136, 0.18) 0%, rgba(20, 184, 166, 0.07) 55%, rgba(248, 250, 252, 0) 100%)",
        }}
      />

      {/* PANEL KIRI: Identitas Sekolah, Kop, Jam WIB & Ujian Aktif */}
      <aside className="relative z-10 flex flex-col justify-between overflow-hidden px-4 pb-0 pt-4 text-[#0f172a] sm:px-8 lg:col-span-5 lg:min-h-screen lg:bg-[#042f2e] lg:px-10 lg:py-9 lg:text-white">
        {/* Dekorasi Mesh & Pola Grid Halus (Desktop) */}
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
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
              <span className="text-teal-300">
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

          {/* Daftar Ujian Aktif (Desktop) */}
          <div className="mt-4 hidden lg:mt-7 lg:block">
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
                Pastikan nama, ruang kelas, dan jurusan Anda sudah sesuai sebelum memulai.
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
      <main className="relative z-10 flex flex-col justify-center px-4 py-4 sm:px-8 lg:col-span-7 lg:min-h-screen lg:px-14 lg:py-4 xl:px-20">
        <div className="mx-auto w-full max-w-lg">
          <div className="overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
            {/* Garis Aksen Teal Atas */}
            <div className="h-1.5 w-full bg-[#0d9488]" />

            <div className="p-5 sm:p-8">
              {sesi && sesi.status !== "NONE" ? (
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tracking-wider text-white shadow-sm ${sesi.status === "FINISHED" ? "bg-[#059669]" : "bg-[#0d9488]"
                        }`}
                    >
                      {sesi.status === "FINISHED" ? "✓" : "CBT"}
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold tracking-tight text-[#0f172a] sm:text-xl">
                        {sesi.status === "FINISHED" ? "Ujian Telah Selesai" : "Sesi Ujian Ditemukan"}
                      </h2>
                      <p className="text-xs text-[#64748b]">
                        {sesi.status === "FINISHED"
                          ? "Perangkat ini terkunci untuk ujian yang sudah selesai"
                          : "Perangkat Anda terhubung dengan sesi ujian aktif"}
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-dashed divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-1 text-sm">
                    <div className="flex items-center justify-between gap-3 py-3">
                      <span className="text-xs text-slate-500">Nama Peserta</span>
                      <span className="text-right font-bold text-[#0f172a]">{sesi.nama}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <span className="text-xs text-slate-500">Kelas / Jurusan</span>
                      <span className="font-semibold text-slate-800">
                        {sesi.ruangKelas} &middot; {sesi.jurusan}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <span className="text-xs text-slate-500">Mata Pelajaran</span>
                      <span className="text-right font-semibold text-slate-800">{sesi.examJudul}</span>
                    </div>
                  </div>

                  {sesiErr && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-3 text-xs font-medium text-[#e11d48]">
                      <span>{sesiErr}</span>
                    </div>
                  )}

                  {sesi.status === "ACTIVE" ? (
                    <div className="mt-5 space-y-3">
                      <button
                        type="button"
                        disabled={sesiBusy}
                        onClick={lanjutkanUjian}
                        className="group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition active:scale-[0.99] disabled:opacity-60"
                        style={{ background: "#0d9488" }}
                      >
                        {sesiBusy && (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        )}
                        <span>{sesiBusy ? "Memuat..." : "Lanjutkan Ujian"}</span>
                        {!sesiBusy && (
                          <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        )}
                      </button>

                      <div className="pt-1 text-center">
                        {sesi.canSwap ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSwapErr("");
                              setSwapInput("");
                              setShowSwapSheet(true);
                            }}
                            className="text-xs font-semibold text-slate-500 underline-offset-4 transition hover:text-[#0f766e] hover:underline"
                          >
                            Salah pilih identitas? Tukar Perangkat
                          </button>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            Batas tukar perangkat mandiri (1x) sudah terpakai. Hubungi admin untuk reset.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <div className="rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-3 text-xs leading-relaxed text-[#065f46]">
                        Jawaban Anda sudah terkirim. Anda tidak perlu logout—silakan tutup aplikasi Riyo Exambro.
                      </div>
                      <button
                        type="button"
                        onClick={lihatBuktiSelesai}
                        className="flex min-h-[46px] w-full items-center justify-center rounded-xl border-2 border-[#0d9488]/40 bg-white px-4 text-sm font-bold text-[#0f766e] transition hover:bg-[#f0fdfa]"
                      >
                        Lihat Bukti Selesai
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Header Form */}
                  <div className="mb-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-xs font-extrabold tracking-wider text-white shadow-sm">
                        CBT
                      </div>
                      <div>
                        <h2 className="text-lg font-extrabold tracking-tight text-[#0f172a] sm:text-xl">
                          Login Peserta Ujian
                        </h2>
                        <p className="text-xs text-[#64748b]">
                          Lengkapi 3 langkah untuk memulai ujian
                        </p>
                      </div>
                    </div>

                    {/* Progress Stepper Kompak */}
                    <div className="mt-5 overflow-hidden rounded-xl border border-[#0d9488]/50 bg-[#f0fdfa]/60">
                      <div className="flex items-center justify-between px-4 py-2.5">
                        {[
                          { num: 1, label: "Tingkat", done: step0Done },
                          { num: 2, label: "Ruang", done: step1Done },
                          { num: 3, label: "Nama", done: step2Done },
                        ].map((step) => (
                          <div key={step.num} className="flex items-center gap-1.5">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${step.done
                                ? "bg-[#0d9488] text-white"
                                : "border border-[#0d9488]/35 bg-white text-[#0f766e]"
                                }`}
                            >
                              {step.done ? "✓" : step.num}
                            </span>
                            <span
                              className={`text-xs font-semibold ${step.done ? "text-[#0f766e]" : "text-slate-600"
                                }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="h-1 w-full bg-[#0d9488]/15">
                        <div
                          className="h-full bg-[#0d9488] transition-all duration-300"
                          style={{
                            width: `${([step0Done, step1Done, step2Done].filter(Boolean).length / 3) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleFormSubmit} className="space-y-4">
                    {/* 1. PILIH TINGKAT (XI / XII) — Segmented Control */}
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                        Tingkat Kelas
                      </label>
                      <div className="grid h-[46px] grid-cols-2 gap-1 rounded-xl border-2 border-[#0d9488]/50 bg-[#f0fdfa] p-1">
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
                              className={`flex h-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-2 text-xs font-bold whitespace-nowrap transition-all select-none ${active
                                ? "border-[#a4b6b5] bg-[#0d9488] text-white shadow-sm"
                                : "border-transparent bg-transparent text-[#0f766e] hover:bg-white/70"
                                }`}
                            >
                              <span
                                className={`flex h-5 w-6 items-center justify-center rounded-md text-[11px] font-extrabold ${active ? "bg-white/20 text-white" : "bg-white text-[#0f766e]"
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
                            ? `Pilih ruang ${tingkat}...`
                            : "Pilih tingkat dulu"
                        }
                        searchPlaceholder={`Cari ruang (${tingkat || "XI"}-A, ${tingkat || "XI"}-B)...`}
                      />
                    </div>

                    {/* 3. NAMA LENGKAP ATAU INPUT MANUAL */}
                    {!manual ? (
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                          Nama Lengkap
                        </label>

                        <Combobox
                          options={siswaOptions}
                          value={sid}
                          onChange={setSid}
                          disabled={!k || loadingSiswa}
                          placeholder={
                            !k
                              ? "Pilih ruang dulu"
                              : loadingSiswa
                                ? "Memuat siswa..."
                                : "Cari / pilih nama..."
                          }
                          searchPlaceholder="Ketik nama atau absen..."
                          emptyText="Nama tidak ditemukan di ruang ini"
                          footerAction={{
                            label: "DAFTAR MANUAL",
                            onClick: () => setManualInfo(true),
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => setManualInfo(true)}
                          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-amber-400/90 bg-amber-50/80 px-3.5 py-2.5 text-xs font-bold text-amber-800 shadow-xs transition hover:border-amber-500 hover:bg-amber-100/70"
                        >
                          <UserPlus className="h-4 w-4 shrink-0" />
                          <span>Daftar Manual</span>
                        </button>

                        {/* Kartu Identitas Siswa Terpilih */}
                        {pilih && (
                          <div className="mt-3.5 overflow-hidden rounded-2xl border-[1.5px] border-[#99f6e4] bg-[#f0fdfa] p-3.5 shadow-sm">
                            <div className="flex items-center gap-3.5">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-sm font-extrabold text-white shadow-sm">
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
                                  <span
                                    className={`rounded-md bg-white px-2 py-0.5 font-semibold shadow-sm ring-1 ${
                                      pilih.jenisKelamin === "P"
                                        ? "text-rose-700 ring-rose-300"
                                        : "text-[#0f766e] ring-teal-200/80"
                                    }`}
                                  >
                                    {k}
                                  </span>
                                  <span
                                    className={`rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 shadow-sm ring-1 ${
                                      pilih.jenisKelamin === "P"
                                        ? "ring-rose-300"
                                        : "ring-teal-200/80"
                                    }`}
                                  >
                                    ABSEN {String(pilih.noAbsen).padStart(2, "0")}
                                  </span>
                                  <span
                                    className={`rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 shadow-sm ring-1 ${
                                      pilih.jenisKelamin === "P"
                                        ? "ring-rose-300"
                                        : "ring-teal-200/80"
                                    }`}
                                  >
                                    {pilih.jurusan}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3.5 rounded-2xl border-2 border-dashed border-amber-400/90 bg-amber-50/80 p-4">
                        <div className="flex items-center justify-between border-b border-amber-300/60 pb-2.5">
                          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Input Data Manual
                          </span>
                          <button
                            type="button"
                            onClick={() => setManual(false)}
                            title="Kembali ke daftar"
                            aria-label="Kembali ke daftar"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300/80 bg-white/80 text-amber-800 transition hover:bg-amber-100"
                          >
                            <X className="h-4 w-4" />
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
                          <Combobox
                            searchable={false}
                            options={["TSM", "TKR", "TKJ", "BISDIG", "DKV", "DPB"].map((j) => ({
                              value: j,
                              label: j,
                            }))}
                            value={m.jurusan}
                            onChange={(val) => setM({ ...m, jurusan: val })}
                            placeholder="-- Pilih Jurusan --"
                          />
                        </div>
                      </div>
                    )}

                    {/* PILIHAN MATA PELAJARAN (Muncul otomatis jika > 1 ujian terbuka bersamaan) */}
                    {examsForTingkat.length > 1 && (
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                          Mata Pelajaran / Ujian
                        </label>
                        <Combobox
                          searchable={false}
                          options={examsForTingkat.map((ex) => ({
                            value: ex.id,
                            label: ex.judul,
                            badge: ex.tingkat,
                          }))}
                          value={effectiveExamId}
                          onChange={setSelectedExamId}
                          placeholder="-- Pilih Ujian --"
                        />
                      </div>
                    )}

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
                      disabled={loadingInit}
                      className="group mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3.5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition-all duration-150 hover:bg-[#0f766e] active:scale-[0.99] disabled:opacity-75"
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
                </>
              )}
            </div>

            {/* Garis Aksen Teal Bawah */}
            <div className="h-1.5 w-full bg-[#0d9488]" />
          </div>
        </div>
      </main>

      {/* MODAL KONFIRMASI IDENTITAS */}
      {konfirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 touch-none bg-slate-950/65 sm:bg-slate-950/60 sm:backdrop-blur-sm"
            onClick={() => !busy && setKonfirm(false)}
          />
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="shrink-0 px-6 py-5 text-white"
              style={{ background: "#0d9488" }}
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

            <div className="overflow-y-auto overscroll-contain p-6">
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
                  <span className="text-xs text-slate-500">Mata Pelajaran</span>
                  <span className="rounded-lg bg-[#f0fdfa] px-2.5 py-1 text-right text-xs font-bold text-[#0f766e] ring-1 ring-teal-200/80">
                    {activeExam?.judul || "-"}
                  </span>
                </div>
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-medium text-slate-700 transition hover:border-slate-300">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#0d9488]"
                />
                <span>
                  Saya memastikan bahwa nama, kelas, nomor absen, dan jurusan di atas benar-benar milik saya sendiri.
                </span>
              </label>

              <div className="mt-3.5 rounded-xl border border-amber-200/80 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
                <div className="flex items-center gap-2 font-semibold text-amber-950">
                  <svg className="h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Peraturan Ujian</span>
                </div>
                <ul className="mt-2 space-y-1 pl-1 text-amber-900/90">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>Dilarang pindah tab/aplikasi atau <i>split screen</i> (tercatat otomatis).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>Tetap dalam mode layar penuh; dilarang salin/tempel dan tombol kembali.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>Waktu ujian langsung berjalan setelah Anda menekan <b>Mulai</b>.</span>
                  </li>
                </ul>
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
                  style={{ background: "#0d9488" }}
                >
                  {busy && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  <span>{busy ? "Memuat..." : "Mulai"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM SHEET: BENTROK PERANGKAT (HP-2 / PEMILIK ASLI) */}
      {conflict && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 touch-none bg-slate-950/65 sm:bg-slate-950/60 sm:backdrop-blur-sm"
            onClick={() => !swapBusy && setConflict(null)}
          />
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="shrink-0 px-6 py-5 text-white"
              style={{ background: "#0d9488" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                Konfirmasi Perangkat
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Identitas Aktif di Perangkat Lain</h2>
            </div>

            <div className="overflow-y-auto overscroll-contain p-6">
              <div className="divide-y divide-dashed divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-1 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Mulai Dikerjakan</span>
                  <span className="font-bold text-[#0f172a]">
                    {new Date(conflict.mulai).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-slate-500">Progres Tersimpan</span>
                  <span className="font-bold text-[#0f766e]">
                    {conflict.pgAnswered} PG &middot; {conflict.isianAnswered} Uraian/Isian
                  </span>
                </div>
              </div>

              <div className="mt-3.5 rounded-xl border border-amber-200/80 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-950">
                {conflict.canSwap ? (
                  <>
                    <p className="font-semibold">Solusi Cepat:</p>
                    <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-amber-900">
                      <li>
                        Jika dipakai teman di kelas: tekan <b>Minta Kode Tukar</b>, lalu minta teman membuka <b>halaman awal</b> aplikasi dan pilih <b>Tukar Perangkat</b>.
                      </li>
                      <li>
                        Jika tidak tahu perangkat mana atau Exambro ter-reset: minta admin klik <b>Lepas Kunci Perangkat</b> (jawaban tetap aman).
                      </li>
                    </ol>
                  </>
                ) : (
                  <p className="text-amber-900">
                    Batas tukar perangkat mandiri (1x) sudah habis. Silakan minta admin klik <b>Lepas Kunci Perangkat</b> (jawaban Anda tetap aman).
                  </p>
                )}
              </div>

              {swapCodeOut && (
                <div className="mt-4 rounded-2xl border-2 border-[#0d9488]/40 bg-[#f0fdfa] p-4 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f766e]">
                    Kode Tukar Perangkat (Berlaku 3 Menit)
                  </p>
                  <p className="mt-1.5 font-mono text-3xl font-extrabold tracking-[0.35em] text-[#042f2e]">
                    {swapCodeOut.code}
                  </p>
                </div>
              )}

              {swapErr && (
                <div className="mt-3 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#e11d48]">
                  {swapErr}
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={swapBusy}
                  onClick={() => setConflict(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Tutup
                </button>
                {conflict.canSwap && !swapCodeOut && (
                  <button
                    type="button"
                    disabled={swapBusy}
                    onClick={mintaKodeTukar}
                    className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-60"
                    style={{ background: "#0d9488" }}
                  >
                    {swapBusy ? "Membuat..." : "Minta Kode Tukar"}
                  </button>
                )}
                {swapCodeOut && (
                  <button
                    type="button"
                    disabled={swapBusy}
                    onClick={masukSetelahTukar}
                    className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-60"
                    style={{ background: "#0d9488" }}
                  >
                    {swapBusy ? "Memeriksa..." : "Masuk Sekarang"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM SHEET: LEPAS & TUKAR PERANGKAT (HP-1) */}
      {showSwapSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 touch-none bg-slate-950/65 sm:bg-slate-950/60 sm:backdrop-blur-sm"
            onClick={() => !swapBusy && setShowSwapSheet(false)}
          />
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="shrink-0 px-6 py-5 text-white"
              style={{ background: "#0d9488" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                Pelepasan Sesi
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Lepas &amp; Tukar Perangkat</h2>
            </div>

            <form onSubmit={konfirmasiLepasPerangkat} className="overflow-y-auto overscroll-contain p-6">
              <p className="text-xs leading-relaxed text-slate-600">
                Masukkan <b>4 digit kode</b> yang tampil di layar HP pemilik identitas ini. Hanya berlaku 1 kali dan tercatat di laporan pengawas.
              </p>

              <div className="mt-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={swapInput}
                  onChange={(e) => setSwapInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="0000"
                  className="h-14 w-full rounded-xl border-2 border-[#0d9488]/50 bg-white text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-[#0f172a] focus:border-[#0d9488] focus:outline-none focus:ring-4 focus:ring-[#0d9488]/20"
                  autoFocus
                />
              </div>

              {swapErr && (
                <div className="mt-3 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#e11d48]">
                  {swapErr}
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={swapBusy}
                  onClick={() => setShowSwapSheet(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={swapBusy || swapInput.length !== 4}
                  className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-50"
                  style={{ background: "#0d9488" }}
                >
                  {swapBusy ? "Memproses..." : "Lepas Perangkat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOTTOM SHEET: PENJELASAN DAFTAR MANUAL */}
      {manualInfo && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 touch-none bg-slate-950/65 sm:bg-slate-950/60 sm:backdrop-blur-sm"
            onClick={() => setManualInfo(false)}
          />
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="shrink-0 px-6 py-5 text-white"
              style={{ background: "#0d9488" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                Informasi Pendaftaran
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Kapan Daftar Manual Digunakan?</h2>
            </div>

            <div className="overflow-y-auto overscroll-contain p-6">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-950">
                <p className="font-semibold">
                  Gunakan fitur ini hanya jika nama Anda benar-benar tidak ada di daftar ruang kelas (misalnya siswa pindahan atau belum terdata).
                </p>
                <ul className="mt-2 space-y-1 text-amber-900">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>Pastikan Anda sudah memilih <b>Tingkat</b> dan <b>Ruang Kelas</b> yang benar terlebih dahulu.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>Jika nama sudah ada di daftar, pilih dari daftar agar tidak terjadi data ganda.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setManualInfo(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cek Daftar Lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setManualInfo(false);
                    setManual(true);
                  }}
                  className="flex items-center justify-center rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition"
                  style={{ background: "#0d9488" }}
                >
                  Lanjut Manual
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* BOTTOM SHEET: BELUM ADA JADWAL UJIAN */}
      {noExamModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div
            className="fixed inset-0 touch-none bg-slate-950/65 sm:bg-slate-950/60 sm:backdrop-blur-sm"
            onClick={() => setNoExamModal(false)}
          />
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div
              className="shrink-0 px-6 py-5 text-white"
              style={{ background: "#0d9488" }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
                Informasi Jadwal
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Belum Ada Jadwal Ujian</h2>
            </div>

            <div className="overflow-y-auto overscroll-contain p-6">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-950">
                <p className="font-semibold">
                  Saat ini belum ada ujian yang aktif atau dibuka untuk <b>Kelas {tingkat}</b>.
                </p>
                <p className="mt-1.5 text-amber-900">
                  Silakan tunggu hingga jadwal pelaksanaan dimulai atau konfirmasi kepada pengawas/panitia ujian.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setNoExamModal(false)}
                className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#0d9488] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0f766e]"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
