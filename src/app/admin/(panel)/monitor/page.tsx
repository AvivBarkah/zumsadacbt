"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CustomSelect from "@/components/CustomSelect";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";

type Exam = {
  id: string;
  judul: string;
  tingkat: string;
  isActive: boolean;
};

type MonitorRow = {
  id: string;
  nomorPeserta: string;
  nama: string;
  kelas: string;
  noAbsen: number;
  jurusan: string;
  isManual: boolean;
  sedangMengerjakan: boolean;
  terlambat: boolean;
  durasiMenit: number | null;
  status: "NORMAL" | "PERIKSA" | "CURIGA";
  keluar: number;
  totalDetik: number;
};

type BelumRow = {
  id: string;
  nama: string;
  kelas: string;
  noAbsen: number;
};

const statusMeta = {
  NORMAL: { dot: "bg-[#059669]", pill: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]", label: "Normal" },
  PERIKSA: { dot: "bg-[#d97706]", pill: "border-[#fde68a] bg-[#fffbeb] text-[#d97706]", label: "Perlu diperiksa" },
  CURIGA: { dot: "bg-[#e11d48]", pill: "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]", label: "Mencurigakan" },
} as const;

function MonitorContent() {
  const sp = useSearchParams();
  const initialExamId = sp.get("examId") || "";

  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState(initialExamId);
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [kelas, setKelas] = useState("");
  const [rows, setRows] = useState<MonitorRow[]>([]);
  const [belum, setBelum] = useState<BelumRow[]>([]);
  const [tab, setTab] = useState<"AKTIF" | "SELESAI" | "BELUM" | "SEMUA">("AKTIF");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unlockingId, setUnlockingId] = useState("");
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [bulkResetting, setBulkResetting] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/exams").then((r) => r.json()),
      fetch("/api/admin/siswa?kelas=__none__").then((r) => r.json()),
    ])
      .then(([exData, sisData]) => {
        const list: Exam[] = exData.exams || [];
        setExams(list);
        setKelasList(sisData.kelas || []);
        setExamId((prev) => {
          if (prev && list.some((e) => e.id === prev)) return prev;
          const active = list.find((e) => e.isActive);
          return active?.id || list[0]?.id || "";
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMonitor = useCallback(
    async (silent = false) => {
      if (!examId) return;
      if (!silent) setRefreshing(true);
      try {
        const r = await fetch(
          `/api/admin/rekap?examId=${encodeURIComponent(examId)}&kelas=${encodeURIComponent(kelas)}&mode=monitor`
        );
        const d = await r.json().catch(() => ({}));
        setRows(d.rows || []);
        setBelum(d.belum || []);
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [examId, kelas]
  );

  useEffect(() => {
    loadMonitor();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadMonitor(true);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadMonitor]);

  async function lepasKunci(row: MonitorRow) {
    if (
      !window.confirm(
        `Lepas kunci perangkat ${row.nama} (${row.kelas})? Jawaban & waktu siswa tetap aman.`
      )
    ) {
      return;
    }
    setUnlockingId(row.id);
    const r = await fetch(`/api/admin/submission/${row.id}`, { method: "PATCH" });
    setUnlockingId("");
    if (r.ok) {
      setToast(`Kunci perangkat ${row.nama} dilepas.`);
      window.setTimeout(() => setToast(""), 2500);
      loadMonitor(true);
    }
  }

  async function bukaUlangSatu(row: MonitorRow) {
    if (
      !window.confirm(
        `Buka ulang sesi ${row.nama} (${row.kelas}) tanpa menghapus jawaban? Siswa bisa melanjutkan ujian kembali.`
      )
    ) {
      return;
    }
    setUnlockingId(row.id);
    const r = await fetch(`/api/admin/submission/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "REOPEN" }),
    });
    setUnlockingId("");
    if (r.ok) {
      setToast(`Sesi ${row.nama} dibuka ulang (jawaban tetap aman).`);
      window.setTimeout(() => setToast(""), 2500);
      loadMonitor(true);
    }
  }

  async function hapusSatu(row: MonitorRow) {
    if (
      !window.confirm(
        `Kosongkan sesi ${row.nama} (${row.kelas}) dari nol? Semua jawaban siswa ini akan dihapus permanen.`
      )
    ) {
      return;
    }
    setUnlockingId(row.id);
    const r = await fetch(`/api/admin/submission/${row.id}`, { method: "DELETE" });
    setUnlockingId("");
    if (r.ok) {
      setToast(`Sesi ${row.nama} berhasil direset dari nol.`);
      window.setTimeout(() => setToast(""), 2500);
      loadMonitor(true);
    }
  }

  async function resetMassal(mode: "REOPEN" | "CLEAR") {
    if (!examId) return;
    setBulkResetting(true);
    try {
      const r =
        mode === "REOPEN"
          ? await fetch("/api/admin/rekap", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ examId, kelas: kelas || undefined }),
            })
          : await fetch(
              `/api/admin/rekap?examId=${encodeURIComponent(examId)}&kelas=${encodeURIComponent(kelas)}`,
              { method: "DELETE" }
            );
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        setResetModalOpen(false);
        setToast(
          mode === "REOPEN"
            ? `${d.updated ?? 0} sesi dibuka ulang (jawaban tetap aman).`
            : `${d.deleted ?? 0} sesi peserta dikosongkan.`
        );
        window.setTimeout(() => setToast(""), 2800);
        loadMonitor(true);
      }
    } finally {
      setBulkResetting(false);
    }
  }

  const activeExams = exams.filter((e) => e.isActive);
  const selectedExam = exams.find((e) => e.id === examId);
  const kelasOpt = kelasList.filter(
    (k) => !selectedExam || k.startsWith(selectedExam.tingkat + "-") || k === selectedExam.tingkat
  );

  const workingRows = useMemo(() => rows.filter((r) => r.sedangMengerjakan), [rows]);
  const doneRows = useMemo(() => rows.filter((r) => !r.sedangMengerjakan), [rows]);
  const alertCount = useMemo(() => rows.filter((r) => r.status !== "NORMAL").length, [rows]);

  const needle = search.toLowerCase().trim();
  const shownRows = useMemo(() => {
    const base =
      tab === "AKTIF" ? workingRows : tab === "SELESAI" ? doneRows : tab === "SEMUA" ? rows : [];
    return base.filter(
      (r) =>
        !needle ||
        r.nama.toLowerCase().includes(needle) ||
        r.kelas.toLowerCase().includes(needle) ||
        r.nomorPeserta.toLowerCase().includes(needle)
    );
  }, [tab, workingRows, doneRows, rows, needle]);

  const shownBelum = useMemo(
    () =>
      belum.filter(
        (b) => !needle || b.nama.toLowerCase().includes(needle) || b.kelas.toLowerCase().includes(needle)
      ),
    [belum, needle]
  );

  if (loading) {
    return (
      <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            Pelaksanaan Ujian
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Monitor Live Ujian
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b]">
            Pantau peserta yang sedang mengerjakan, pelanggaran, dan lepas kunci perangkat secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {rows.length > 0 && (
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Massal</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadMonitor()}
            disabled={refreshing || !examId}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:border-[#0d9488] hover:text-[#0f766e] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-[#0d9488]" : ""}`} />
            <span>Perbarui</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669] shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {exams.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#0f172a]">Belum ada ujian yang dibuat</p>
          <p className="mt-1 text-xs text-[#64748b]">
            Buat dan aktifkan ujian terlebih dahulu di menu Ujian &amp; Bank Soal.
          </p>
          <Link
            href="/admin/ujian"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f766e]"
          >
            Buka Ujian &amp; Bank Soal
          </Link>
        </div>
      ) : (
        <>
          {activeExams.length === 0 && (
            <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-xs font-semibold text-[#92400e]">
              Saat ini belum ada ujian berstatus <b>Aktif</b>. Menampilkan data dari ujian yang dipilih di bawah.
            </div>
          )}

          {/* Filter Bar */}
          <div className="grid gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm sm:grid-cols-3">
            <div className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              <span>Pilih Ujian</span>
              <CustomSelect
                className="mt-1 w-full"
                buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
                options={exams.map((ex) => ({
                  value: ex.id,
                  label: `${ex.isActive ? "[AKTIF] " : ""}${ex.judul} (Kelas ${ex.tingkat})`,
                }))}
                value={examId}
                onChange={(val) => {
                  setExamId(val);
                  setKelas("");
                }}
                placeholder="Pilih Ujian"
              />
            </div>

            <div className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              <span>Filter Kelas</span>
              <CustomSelect
                className="mt-1 w-full"
                buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white"
                options={[
                  { value: "", label: "Semua Kelas" },
                  ...kelasOpt.map((k) => ({ value: k, label: k })),
                ]}
                value={kelas}
                onChange={setKelas}
                placeholder="Semua Kelas"
              />
            </div>

            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              Cari Peserta
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nama, kelas, atau no. peserta..."
                  className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 pl-9 pr-3 text-sm font-medium text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
                />
              </div>
            </label>
          </div>

          {/* Live KPI */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              {
                label: "Sedang Mengerjakan",
                value: workingRows.length,
                icon: Activity,
                bg: "border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]",
              },
              {
                label: "Sudah Selesai",
                value: doneRows.length,
                icon: CheckCircle2,
                bg: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]",
              },
              {
                label: "Belum Masuk",
                value: belum.length,
                icon: Clock3,
                bg: "border-slate-200 bg-slate-50 text-slate-700",
              },
              {
                label: "Perlu Perhatian",
                value: alertCount,
                icon: AlertTriangle,
                bg: "border-[#fecdd3] bg-[#fff1f2] text-[#e11d48]",
              },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div
                  key={k.label}
                  className="flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm"
                >
                  <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${k.bg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                      {k.label}
                    </p>
                    <p className="text-xl font-extrabold tabular-nums text-[#0f172a]">{k.value}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["AKTIF", `Sedang Mengerjakan (${workingRows.length})`],
                ["BELUM", `Belum Masuk (${belum.length})`],
                ["SELESAI", `Sudah Selesai (${doneRows.length})`],
                ["SEMUA", `Semua Masuk (${rows.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`h-9 rounded-xl border px-3.5 text-xs font-bold transition ${
                  tab === key
                    ? "border-[#0d9488] bg-[#0d9488] text-white shadow-sm"
                    : "border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#0d9488] hover:text-[#0f766e]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Content */}
          {tab === "BELUM" ? (
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
              {shownBelum.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748b]">
                  <Users className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                  Semua peserta di filter ini sudah masuk ujian.
                </div>
              ) : (
                <div className="divide-y divide-[#f1f5f9]">
                  {shownBelum.map((b) => (
                    <div key={b.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <p className="font-bold text-[#0f172a]">{b.nama}</p>
                        <p className="text-xs text-[#64748b]">
                          {b.kelas} &middot; Absen {b.noAbsen}
                        </p>
                      </div>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        Belum Login
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
              {shownRows.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748b]">
                  Tidak ada peserta pada kategori ini.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                      <tr>
                        <th className="px-4 py-3">Peserta</th>
                        <th className="px-4 py-3">Kelas</th>
                        <th className="px-4 py-3">Status Ujian</th>
                        <th className="px-4 py-3">Pengawasan</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1f5f9]">
                      {shownRows.map((r) => {
                        const meta = statusMeta[r.status];
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0f172a]">{r.nama}</p>
                              <p className="text-xs text-[#64748b]">
                                {r.nomorPeserta} &middot; {r.jurusan}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-semibold text-[#334155]">{r.kelas}</td>
                            <td className="px-4 py-3">
                              {r.sedangMengerjakan ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-0.5 text-[11px] font-bold text-[#0f766e]">
                                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0d9488]" />
                                  Mengerjakan
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                                  Selesai {r.durasiMenit ? `(${r.durasiMenit} mnt)` : ""}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.pill}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                                {meta.label}
                                {r.keluar > 0 ? ` (${r.keluar}x / ${r.totalDetik}d)` : ""}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {r.sedangMengerjakan ? (
                                  <button
                                    type="button"
                                    disabled={unlockingId === r.id}
                                    onClick={() => lepasKunci(r)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                  >
                                    <KeyRound className="h-3 w-3" />
                                    <span>{unlockingId === r.id ? "..." : "Lepas Kunci"}</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={unlockingId === r.id}
                                    onClick={() => bukaUlangSatu(r)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-1.5 text-[11px] font-bold text-[#0f766e] hover:bg-teal-100 disabled:opacity-50"
                                    title="Buka ulang sesi tanpa menghapus jawaban"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>{unlockingId === r.id ? "..." : "Buka Ulang"}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={unlockingId === r.id}
                                  onClick={() => hapusSatu(r)}
                                  className="inline-flex items-center rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-2 py-1.5 text-[11px] font-bold text-[#e11d48] hover:bg-rose-100 disabled:opacity-50"
                                  title="Reset dari nol (hapus jawaban)"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                                <Link
                                  href={`/admin/rekap/${r.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0f766e]"
                                >
                                  <span>Detail</span>
                                  <ChevronRight className="h-3 w-3" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {resetModalOpen && selectedExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !bulkResetting && setResetModalOpen(false)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#0f172a]">
              Reset Massal &ldquo;{selectedExam.judul}&rdquo;
            </h3>
            <p className="mt-1.5 text-xs text-[#64748b]">
              Berlaku untuk {kelas ? `kelas ${kelas}` : "semua kelas"} ({rows.length} peserta masuk):
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={bulkResetting}
                onClick={() => resetMassal("REOPEN")}
                className="w-full rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] p-3.5 text-left transition hover:bg-teal-100/70 disabled:opacity-60"
              >
                <p className="text-xs font-extrabold text-[#0f766e]">
                  Reset Sesi (Jawaban Tetap Aman)
                </p>
                <p className="mt-0.5 text-[11px] text-[#0f766e]/80">
                  Buka ulang semua sesi &amp; lepas kunci perangkat tanpa menghapus jawaban yang sudah terisi.
                </p>
              </button>

              <button
                type="button"
                disabled={bulkResetting}
                onClick={() => resetMassal("CLEAR")}
                className="w-full rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-3.5 text-left transition hover:bg-rose-100/70 disabled:opacity-60"
              >
                <p className="text-xs font-extrabold text-[#e11d48]">
                  Kosongkan Peserta (Hapus Semua Jawaban)
                </p>
                <p className="mt-0.5 text-[11px] text-[#9f1239]/80">
                  Hapus seluruh sesi, jawaban, dan log pelanggaran agar ujian mulai dari nol lagi.
                </p>
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={bulkResetting}
                onClick={() => setResetModalOpen(false)}
                className="h-9 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MonitorPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-60 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      }
    >
      <MonitorContent />
    </Suspense>
  );
}
