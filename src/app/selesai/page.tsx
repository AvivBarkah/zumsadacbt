"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Kop from "@/components/Kop";

type Receipt = {
  nama: string;
  kelas: string;
  judul: string;
  terjawab: number;
  total: number;
  waktu: string;
};

export default function Selesai() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("cbt_receipt");
      if (raw) setReceipt(JSON.parse(raw));
    } catch {}
  }, []);

  return (
    <main className="min-h-screen bg-[#f8fafc] pb-12 text-[#0f172a]">
      <Kop />

      <div className="mx-auto max-w-md px-4 pt-6">
        <div className="overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
          {/* Garis Aksen Teal */}
          <div
            className="h-1.5 w-full"
            style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
          />

          <div className="p-6 text-center sm:p-7">
            {/* Ikon Centang */}
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            {/* Badge Status */}
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#059669]">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              <span>Selesai &amp; Tersimpan</span>
            </div>

            <h1 className="mt-3 text-xl font-extrabold tracking-tight text-[#0f172a]">
              Ujian Telah Selesai
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
              Terima kasih, jawaban Anda telah berhasil direkam oleh sistem.
            </p>

            {/* Kartu Bukti Selesai (Tanpa Nilai) */}
            {receipt && (
              <div className="mt-5 divide-y divide-dashed divide-slate-200 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-1 text-left text-xs">
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[#64748b]">Nama Peserta</span>
                  <span className="text-right font-bold text-[#0f172a]">{receipt.nama}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[#64748b]">Kelas</span>
                  <span className="rounded bg-[#f0fdfa] px-2 py-0.5 font-bold text-[#0f766e] ring-1 ring-[#ccfbf1]">
                    {receipt.kelas}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[#64748b]">Mata Pelajaran</span>
                  <span className="text-right font-semibold text-[#0f172a]">{receipt.judul}</span>
                </div>
                {receipt.total > 0 && (
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <span className="text-[#64748b]">Soal Terjawab</span>
                    <span className="font-bold tabular-nums text-[#059669]">
                      {receipt.terjawab} / {receipt.total} soal
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[#64748b]">Waktu Selesai</span>
                  <span className="font-mono font-bold text-[#0f172a]">{receipt.waktu} WIB</span>
                </div>
              </div>
            )}

            {/* Instruksi untuk Pengawas */}
            <div className="mt-5 rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] px-4 py-3 text-xs leading-relaxed text-[#0f766e]">
              Silakan <b>tunjukkan layar ini kepada pengawas</b>, kemudian tutup aplikasi Riyo Exambro dan keluar ruangan dengan tertib.
            </div>

            <Link
              href="/"
              className="mt-5 flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#e2e8f0] bg-white px-4 text-sm font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
            >
              Kembali ke Halaman Awal
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
