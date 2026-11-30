"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LoaderCircle,
  Users,
} from "lucide-react";

type Exam = {
  id: string;
  judul: string;
  tingkat: string;
  durasiMenit: number;
  isActive: boolean;
  _count: { questions: number; submissions: number };
};

export default function DashboardPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [totalSiswa, setTotalSiswa] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/exams").then((r) => r.json()),
      fetch("/api/admin/siswa").then((r) => r.json()),
    ])
      .then(([exData, sisData]) => {
        setExams(exData.exams || []);
        setTotalSiswa((sisData.siswa || []).length);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeExams = exams.filter((e) => e.isActive).length;
  const totalSoal = exams.reduce((sum, e) => sum + e._count.questions, 0);
  const totalMasuk = exams.reduce((sum, e) => sum + e._count.submissions, 0);

  if (loading) {
    return (
      <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
          Ringkasan Sistem
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
          Dashboard Workspace Guru
        </h1>
        <p className="mt-0.5 text-sm text-[#64748b]">
          ASAS Ganjil 2026/2027 &middot; SMKS Nahdlatul Ulama 2 Kedungpring
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: "Ujian Aktif",
            value: `${activeExams} / ${exams.length}`,
            icon: CalendarDays,
            bg: "border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]",
          },
          {
            label: "Total Butir Soal",
            value: totalSoal,
            icon: BookOpen,
            bg: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]",
          },
          {
            label: "Peserta Sudah Masuk",
            value: totalMasuk,
            icon: Users,
            bg: "border-[#fde68a] bg-[#fffbeb] text-[#d97706]",
          },
          {
            label: "Total Data Siswa",
            value: totalSiswa,
            icon: GraduationCap,
            bg: "border-[#e2e8f0] bg-slate-100 text-slate-700",
          },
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

      {/* Status Ujian Saat Ini */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div
          className="h-1.5 w-full"
          style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
        />
        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#0f172a]">Status Pelaksanaan Ujian</h2>
          <Link
            href="/admin/ujian"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0d9488] hover:text-[#0f766e]"
          >
            Kelola Ujian <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#f1f5f9]">
          {exams.map((e) => (
            <div
              key={e.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f766e]">
                    KELAS {e.tingkat}
                  </span>
                  {e.isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                      <CheckCircle2 className="h-3 w-3" /> Aktif
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                      <AlertTriangle className="h-3 w-3" /> Nonaktif
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-base font-bold text-[#0f172a]">{e.judul}</p>
                <p className="text-xs text-[#64748b]">
                  {e._count.questions} soal &middot; {e.durasiMenit} menit &middot; {e._count.submissions} peserta masuk
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/ujian/${e.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-bold text-[#0f172a] hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
                >
                  Kelola Soal
                </Link>
                <Link
                  href={`/admin/lembar-kerja?examId=${e.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] px-3 text-xs font-bold text-[#0f766e] hover:bg-teal-100"
                >
                  <FileText className="h-3.5 w-3.5" /> Lembar Kerja
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Akses Cepat */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/admin/rekap",
            title: "Rekap & Pelanggaran",
            desc: "Pantau nilai otomatis, status keluar halaman, dan unduh CSV.",
            icon: Users,
          },
          {
            href: "/admin/koreksi",
            title: "Koreksi Isian",
            desc: "Nilai jawaban uraian siswa per nomor soal dengan tombol skor cepat.",
            icon: ClipboardCheck,
          },
          {
            href: "/admin/lembar-kerja",
            title: "Lembar Kerja (PDF)",
            desc: "Cetak atau simpan PDF lembar jawaban seluruh siswa per kelas.",
            icon: FileText,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition hover:border-[#0d9488] hover:bg-[#f0fdfa]/40"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]">
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0d9488]" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#0f172a]">{card.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#64748b]">{card.desc}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
