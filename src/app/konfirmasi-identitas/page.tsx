"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  Hash,
  Info,
  School,
  User,
} from "lucide-react";

type PendingLogin = {
  studentId?: string;
  manual?: { nama: string; ruangKelas: string; jurusan: string };
  examId?: string;
  tingkat?: string;
  acknowledged?: boolean;
  display?: {
    nama: string;
    kelas: string;
    absen: string;
    jurusan: string;
  };
};

const TATA_TERTIB = [
  "Berdoa sebelum memulai dan kerjakan soal dengan jujur serta mandiri.",
  "Dilarang membuka aplikasi lain, berpindah tab, atau menutup layar selama ujian berlangsung.",
  "Dilarang bekerja sama, menyalin soal, atau mendokumentasikan layar ujian.",
  "Pastikan koneksi internet dan daya baterai perangkat dalam kondisi stabil.",
  "Segera laporkan kepada pengawas ruang apabila mengalami kendala teknis.",
];

export default function KonfirmasiIdentitasPage() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingLogin | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("cbt_pending_login");
      if (!raw) {
        router.replace("/");
        return;
      }
      const parsed = JSON.parse(raw) as PendingLogin;
      if (!parsed || (!parsed.studentId && !parsed.manual)) {
        router.replace("/");
        return;
      }
      setPending(parsed);
      setConfirmed(Boolean(parsed.acknowledged));
    } catch {
      router.replace("/");
    }
  }, [router]);

  function handleContinue() {
    if (!confirmed || !pending) return;
    try {
      sessionStorage.setItem(
        "cbt_pending_login",
        JSON.stringify({ ...pending, acknowledged: true })
      );
      router.push("/konfirmasi");
    } catch {
      router.push("/");
    }
  }

  const nama = pending?.display?.nama || pending?.manual?.nama || "-";
  const kelas = pending?.display?.kelas || pending?.manual?.ruangKelas || "-";
  const rawAbsen = pending?.display?.absen || "-";
  const absen = rawAbsen.replace(/^No\.\s*/i, "");
  const jurusan = pending?.display?.jurusan || pending?.manual?.jurusan || "-";

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-[#050505] sm:flex sm:items-start sm:justify-center sm:px-4 sm:py-8">
      <div className="flex min-h-screen w-full flex-col overflow-hidden bg-white sm:min-h-[680px] sm:max-w-2xl sm:rounded-[16px] sm:border sm:border-[#E5E7EB] sm:shadow-[0_10px_30px_-8px_rgba(0,0,0,0.08)]">
        {/* 1. APPBAR (#008577 + #30C0A5 DOME PATTERN) */}
        <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-[#008577] px-4 py-4 text-white">
          <svg
            className="pointer-events-none absolute bottom-0 right-0 opacity-30"
            width="200"
            height="84"
            viewBox="0 0 200 84"
            fill="none"
            aria-hidden="true"
          >
            <path d="M100 8C130 8 156 36 168 84H32C44 36 70 8 100 8Z" fill="#30C0A5" />
            <path
              d="M158 24C178 24 194 44 204 84H112C122 44 138 24 158 24Z"
              fill="#30C0A5"
              fillOpacity="0.55"
            />
            <circle
              cx="100"
              cy="42"
              r="15"
              stroke="#FFFFFF"
              strokeOpacity="0.2"
              strokeWidth="1.5"
            />
          </svg>

          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Kembali"
            className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative z-10 min-w-0">
            <p className="truncate text-[11px] font-medium leading-snug text-[#E6FAF7]">
              ASAS Semester Ganjil 2026/2027
            </p>
            <h1 className="truncate text-base font-bold leading-tight tracking-tight text-white">
              Konfirmasi Identitas Peserta
            </h1>
          </div>
        </header>

        {/* BODY CONTENT */}
        <main className="flex-1 overflow-y-auto bg-white">
          {/* 2. SECTION: DATA PESERTA */}
          <section className="px-4 pb-3 pt-5">
            <h2 className="mb-3 flex items-center gap-2.5 text-sm font-bold text-[#1F2937]">
              <span
                className="inline-block h-[18px] w-1 shrink-0 rounded-full bg-[#917260]"
                aria-hidden="true"
              />
              <span>Data Peserta</span>
            </h2>

            <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
              {/* Row 1: Nama */}
              <div className="flex items-center gap-3.5 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E2FCEF] text-[#00796B]">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#595B5E]">Nama</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[#050505]">
                    {nama}
                  </p>
                </div>
              </div>

              {/* Row 2: Kelas (Kiri) & No. Absen (Kanan) */}
              <div className="grid grid-cols-2 divide-x divide-[#E5E7EB]">
                <div className="flex items-center gap-3 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E2FCEF] text-[#00796B]">
                    <School className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-[#595B5E]">Kelas</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#050505]">
                      {kelas}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E2FCEF] text-[#00796B]">
                    <Hash className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-[#595B5E]">No. Absen</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#050505]">
                      {absen}
                    </p>
                  </div>
                </div>
              </div>

              {/* Row 3: Jurusan */}
              <div className="flex items-center gap-3.5 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E2FCEF] text-[#00796B]">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#595B5E]">Jurusan</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#050505]">
                    {jurusan}
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-2.5 px-0.5 text-[11px] leading-relaxed text-[#595B5E]">
              Jika terdapat kesalahan data, silakan hubungi pengawas ruang.
            </p>
          </section>

          {/* 3. KARTU CHECKBOX KONFIRMASI IDENTITAS */}
          <section className="px-4 pb-5 pt-1">
            <div
              role="checkbox"
              aria-checked={confirmed}
              tabIndex={0}
              onClick={() => setConfirmed((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setConfirmed((prev) => !prev);
                }
              }}
              className={`flex cursor-pointer select-none items-start gap-3.5 rounded-[12px] p-4 transition-all duration-200 ${
                confirmed
                  ? "border-2 border-[#008577] bg-[#E2FCEF]"
                  : "border border-[#D1D5DB] bg-white hover:border-[#009788]/60"
              }`}
            >
              <div
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-all duration-200 ${
                  confirmed
                    ? "border-[#008577] bg-[#008577]"
                    : "border-[#D1D5DB] bg-white"
                }`}
              >
                {confirmed && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
              </div>

              <p className="text-xs font-medium leading-relaxed text-[#1F2937]">
                Saya memastikan bahwa identitas di atas adalah benar-benar milik saya sendiri.
              </p>
            </div>
          </section>

          {/* 4. SECTION: TATA TERTIB UJIAN */}
          <section className="px-4 pb-6">
            <div className="space-y-3.5 rounded-[12px] border border-[#E5CCA3] bg-[#FFF8EB] p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2DEC0] text-[#7A5438]">
                  <Info className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-[#5C3D28]">Tata Tertib Ujian</h2>
              </div>

              <ol className="space-y-2.5">
                {TATA_TERTIB.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] bg-[#F2DEC0] text-[11px] font-bold text-[#6E4A30]">
                      {idx + 1}
                    </span>
                    <p className="text-xs leading-relaxed text-[#453122]">{rule}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </main>

        {/* 5. STICKY BOTTOM BAR & CTA */}
        <footer className="sticky bottom-0 shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
          <button
            type="button"
            disabled={!confirmed || !pending}
            onClick={handleContinue}
            className={`flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-3.5 text-sm font-semibold transition-all duration-200 ${
              confirmed && pending
                ? "cursor-pointer bg-[#008577] text-white shadow-sm hover:bg-[#006E63] active:scale-[0.99]"
                : "cursor-not-allowed bg-[#E2E8F0] text-[#475569]"
            }`}
          >
            <span>Lanjut</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  );
}
