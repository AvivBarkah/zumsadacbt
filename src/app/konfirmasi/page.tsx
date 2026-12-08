"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StudentTopbar } from "@/components/layout/StudentTopbar";

type PendingLogin = {
  studentId?: string;
  manual?: { nama: string; ruangKelas: string; jurusan: string };
  examId?: string;
  tingkat?: string;
  acknowledged: boolean;
  display?: {
    nama: string;
    kelas: string;
    absen: string;
    jurusan: string;
  };
};

type ExamDetail = {
  id: string;
  judul: string;
  tingkat: string;
  durasiMenit: number;
  toleransiMenit: number;
  minMenit: number;
  totalSoal: number;
  pgCount: number;
  isianCount: number;
  antiCheat?: string[];
};

export default function KonfirmasiUjianPage() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingLogin | null>(null);
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let parsed: PendingLogin | null = null;
    try {
      const raw = sessionStorage.getItem("cbt_pending_login");
      if (raw) parsed = JSON.parse(raw);
    } catch {}

    if (!parsed || (!parsed.studentId && !parsed.manual)) {
      router.replace("/");
      return;
    }

    setPending(parsed);

    const qs = new URLSearchParams();
    if (parsed.examId) qs.set("examId", parsed.examId);
    if (parsed.tingkat) qs.set("tingkat", parsed.tingkat);

    fetch(`/api/konfirmasi?${qs.toString()}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d.exam) {
          throw new Error(d.error || "Gagal memuat detail ujian.");
        }
        setExam(d.exam);
      })
      .catch((e: unknown) => {
        setErr(e instanceof Error ? e.message : "Gagal memuat detail ujian.");
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function mulaiMengerjakan() {
    if (!pending || busy) return;
    setBusy(true);
    setErr("");
    try {
      const existingDeviceId =
        typeof window !== "undefined" ? localStorage.getItem("cbt_device_id") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (existingDeviceId) {
        headers["x-device-id"] = existingDeviceId;
      }

      const res = await fetch("/api/mulai", {
        method: "POST",
        headers,
        body: JSON.stringify(
          pending.manual
            ? {
                manual: pending.manual,
                examId: exam?.id || pending.examId,
                acknowledged: true,
              }
            : {
                studentId: pending.studentId,
                examId: exam?.id || pending.examId,
                acknowledged: true,
              }
        ),
      });
      const d = await res.json();
      if (!res.ok) {
        setBusy(false);
        if (d.code === "CONFLICT_DEVICE" && d.conflict) {
          try {
            sessionStorage.setItem("cbt_conflict_redirect", JSON.stringify(d.conflict));
          } catch {}
          router.push("/");
          return;
        }
        setErr(d.error || "Gagal memulai ujian.");
        return;
      }

      if (d.deviceId) {
        try {
          localStorage.setItem("cbt_device_id", d.deviceId);
        } catch {}
      }
      try {
        sessionStorage.removeItem("cbt_pending_login");
      } catch {}
      router.push("/ujian");
    } catch {
      setBusy(false);
      setErr("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    }
  }

  const jenisSoalLabel = (() => {
    if (!exam) return "-";
    const parts: string[] = [];
    if (exam.pgCount > 0) parts.push(`${exam.pgCount} Pilihan Ganda`);
    if (exam.isianCount > 0) parts.push(`${exam.isianCount} Isian Singkat`);
    return parts.length > 0 ? parts.join(" • ") : "Belum ada soal";
  })();

  const ac = new Set(exam?.antiCheat || []);
  const larangan: string[] = [];
  if (ac.has("KELUAR")) larangan.push("pindah aplikasi/tab");
  if (ac.has("SPLIT_SCREEN")) larangan.push("layar terbagi (split screen)");
  if (ac.has("KELUAR_FULLSCREEN")) larangan.push("keluar layar penuh");
  if (ac.has("COPY_PASTE")) larangan.push("menyalin/menempel teks");
  if (ac.has("TOMBOL_BACK")) larangan.push("menekan tombol kembali");
  const lockDevice = ac.has("KUNCI_PERANGKAT");

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <StudentTopbar
        backHref="/konfirmasi-identitas"
        backLabel="Kembali"
        title="Konfirmasi Ujian"
        subtitle="Periksa detail ujian dan petunjuk sebelum mulai"
      />

      <main className="mx-auto max-w-2xl px-4 py-5 pb-28 sm:px-6 sm:py-8">
        {loading ? (
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        ) : (
          <div className="space-y-4">
            {pending?.display && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Peserta Ujian
                    </p>
                    <p className="mt-0.5 text-base font-extrabold text-[#0f172a]">
                      {pending.display.nama}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                      {pending.display.kelas} &middot; {pending.display.absen}
                    </span>
                    <span className="rounded-lg bg-[#f0fdfa] px-2.5 py-1 text-[#0f766e] ring-1 ring-teal-200/80">
                      {pending.display.jurusan}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {err && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                {err}
              </div>
            )}

            {exam && (
              <>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-[#f0fdfa] px-5 py-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">
                      Informasi Ujian &middot; Tingkat {exam.tingkat}
                    </p>
                    <h1 className="mt-0.5 text-lg font-extrabold text-[#0f172a] sm:text-xl">
                      {exam.judul}
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="p-4 sm:p-5">
                      <p className="text-xs font-medium text-slate-500">Durasi Waktu</p>
                      <p className="mt-1 text-base font-bold text-[#0f172a]">
                        {exam.durasiMenit === 0
                          ? "Tanpa batas waktu"
                          : `${exam.durasiMenit} menit`}
                      </p>
                      {exam.durasiMenit > 0 && exam.minMenit > 0 && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Minimal pengerjaan {exam.minMenit} menit
                        </p>
                      )}
                    </div>

                    <div className="p-4 sm:p-5">
                      <p className="text-xs font-medium text-slate-500">Jumlah Soal</p>
                      <p className="mt-1 text-base font-bold text-[#0f172a]">
                        {exam.totalSoal} soal
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Tersimpan otomatis
                      </p>
                    </div>

                    <div className="p-4 sm:p-5">
                      <p className="text-xs font-medium text-slate-500">Jenis Soal</p>
                      <p className="mt-1 text-sm font-bold text-[#0f766e]">
                        {jenisSoalLabel}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-amber-300/80 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 shadow-sm">
                  <div className="flex items-center gap-2.5 text-base font-bold text-amber-950">
                    <svg
                      className="h-5 w-5 shrink-0 text-amber-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <h2>Hal-Hal yang Perlu Diperhatikan</h2>
                  </div>

                  <ul className="mt-3.5 space-y-2.5 text-[13.5px] text-amber-900 sm:text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        Awali dengan membaca <b>Basmalah</b> dan berdo&apos;a sebelum mulai mengerjakan soal.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        Kerjakan dengan <b>jujur, tenang, teliti</b>, serta perhatikan batas waktu pengerjaan.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        Pastikan koneksi internet &amp; baterai perangkat cukup
                        {ac.has("KELUAR")
                          ? ", serta aktifkan mode Jangan Ganggu agar notifikasi tidak memicu peringatan keluar."
                          : "."}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        {larangan.length > 0
                          ? `Dilarang ${larangan.join(", ")} selama ujian berlangsung (pelanggaran tercatat otomatis).`
                          : "Pengawasan anti-curang tidak diaktifkan pada ujian ini (mode santai)."}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        {lockDevice
                          ? "Ujian terkunci pada perangkat ini. Jawaban tersimpan otomatis."
                          : "Jawaban tersimpan otomatis. Jika aplikasi tertutup, buka kembali dan masuk dengan identitas yang sama."}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>
                        {exam.durasiMenit === 0
                          ? "Ujian ini tidak memiliki batas waktu pengerjaan."
                          : "Waktu ujian langsung berjalan setelah Anda menekan tombol Mulai Mengerjakan."}
                      </span>
                    </li>
                  </ul>
                </section>
              </>
            )}
          </div>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => router.push("/konfirmasi-identitas")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={loading || busy || !exam}
            onClick={mulaiMengerjakan}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0f766e] disabled:opacity-60"
          >
            {busy && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            <span>{busy ? "Memulai Ujian..." : "Mulai Mengerjakan"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
