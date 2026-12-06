"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Users,
  X,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

type Exam = {
  id: string;
  judul: string;
  tingkat: "X" | "XI" | "XII";
  durasiMenit: number;
  toleransiMenit: number;
  minMenit: number;
  acakSoal: boolean;
  acakOpsi: boolean;
  isActive: boolean;
  mulaiAt: string | null;
  selesaiAt: string | null;
  _count: { questions: number; submissions: number };
};

const pad2 = (n: number) => String(n).padStart(2, "0");

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatScheduleLabel(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function DateTime24Input({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const [datePart, timePart = ""] = value ? value.split("T") : ["", ""];
  const [hour = "", minute = ""] = timePart.split(":");

  const update = (d: string, h: string, m: string) => {
    if (!d && !h && !m) {
      onChange("");
      return;
    }
    const now = new Date();
    const fallbackDate = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    onChange(`${d || fallbackDate}T${h || "07"}:${m || "00"}`);
  };

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      <input
        type="date"
        className="h-10 min-w-0 flex-1 rounded-xl border border-[#e2e8f0] bg-white px-2.5 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        value={datePart}
        onChange={(e) => update(e.target.value, hour, minute)}
      />
      <div className="flex items-center gap-1">
        <CustomSelect
          ariaLabel="Jam (24 jam)"
          className="w-[68px]"
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-white px-2.5 text-xs font-bold text-[#0f172a] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          menuClassName="w-20"
          value={hour}
          onChange={(val) => update(datePart, val, minute)}
          options={[
            { value: "", label: "--" },
            ...Array.from({ length: 24 }, (_, i) => ({ value: pad2(i), label: pad2(i) })),
          ]}
        />
        <span className="text-xs font-bold text-slate-400">:</span>
        <CustomSelect
          ariaLabel="Menit"
          className="w-[68px]"
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-white px-2.5 text-xs font-bold text-[#0f172a] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          menuClassName="w-20"
          value={minute}
          onChange={(val) => update(datePart, hour, val)}
          options={[
            { value: "", label: "--" },
            ...Array.from({ length: 12 }, (_, i) => ({ value: pad2(i * 5), label: pad2(i * 5) })),
          ]}
        />
      </div>
    </div>
  );
}

export default function AdminUjianPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTingkat, setFilterTingkat] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [togglingId, setTogglingId] = useState("");
  const [toast, setToast] = useState("");
  const [err, setErr] = useState("");

  // Modal Create
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    judul: "",
    tingkat: "X" as "X" | "XI" | "XII",
    batasiWaktu: true,
    durasiMenit: 60,
    toleransiMenit: 10,
    minMenit: 30,
  });

  // Modal Edit
  const [editTarget, setEditTarget] = useState<Exam | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editErr, setEditErr] = useState("");
  const [editForm, setEditForm] = useState({
    judul: "",
    tingkat: "X" as "X" | "XI" | "XII",
    batasiWaktu: true,
    durasiMenit: 60,
    toleransiMenit: 10,
    minMenit: 30,
    acakSoal: true,
    acakOpsi: true,
    mulaiAt: "",
    selesaiAt: "",
  });

  // Modal Delete & Reset
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetTarget, setResetTarget] = useState<Exam | null>(null);
  const [resetting, setResetting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  };

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const r = await fetch("/api/admin/exams");
      const d = await r.json();
      setExams(d.exams || []);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeCount = useMemo(() => exams.filter((e) => e.isActive).length, [exams]);
  const questionCount = useMemo(
    () => exams.reduce((sum, e) => sum + e._count.questions, 0),
    [exams]
  );
  const totalSubmissions = useMemo(
    () => exams.reduce((sum, e) => sum + e._count.submissions, 0),
    [exams]
  );

  const shown = useMemo(() => {
    const q = search.toLowerCase().trim();
    return [...exams]
      .sort((a, b) => Number(b.isActive) - Number(a.isActive))
      .filter((e) => {
        if (filterTingkat && e.tingkat !== filterTingkat) return false;
        if (filterStatus === "AKTIF" && !e.isActive) return false;
        if (filterStatus === "NONAKTIF" && e.isActive) return false;
        if (q && !e.judul.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [exams, filterTingkat, filterStatus, search]);

  async function toggleActive(exam: Exam, nextActive: boolean) {
    setErr("");
    setTogglingId(exam.id);
    setExams((prev) =>
      prev.map((item) => (item.id === exam.id ? { ...item, isActive: nextActive } : item))
    );
    try {
      const r = await fetch(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal mengubah status ujian");
        await load(true);
        return;
      }
      showToast(nextActive ? `Ujian "${exam.judul}" diaktifkan.` : `Ujian "${exam.judul}" dinonaktifkan.`);
      await load(true);
    } finally {
      setTogglingId("");
    }
  }

  async function createExam(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (newForm.batasiWaktu && newForm.durasiMenit < 1) {
      setErr("Durasi ujian minimal 1 menit.");
      return;
    }
    if (newForm.batasiWaktu && newForm.minMenit > newForm.durasiMenit) {
      setErr("Waktu minimal pengerjaan tidak boleh melebihi durasi ujian.");
      return;
    }
    setCreating(true);
    try {
      const r = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: newForm.judul,
          tingkat: newForm.tingkat,
          durasiMenit: newForm.batasiWaktu ? newForm.durasiMenit : 0,
          toleransiMenit: newForm.batasiWaktu ? newForm.toleransiMenit : 0,
          minMenit: newForm.batasiWaktu ? newForm.minMenit : 0,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal membuat ujian");
        return;
      }
      setShowNew(false);
      setNewForm({
        judul: "",
        tingkat: "X",
        batasiWaktu: true,
        durasiMenit: 60,
        toleransiMenit: 10,
        minMenit: 30,
      });
      showToast("Ujian baru berhasil dibuat.");
      await load(true);
    } finally {
      setCreating(false);
    }
  }

  function openEdit(exam: Exam) {
    setEditErr("");
    setEditTarget(exam);
    const hasLimit = exam.durasiMenit > 0;
    setEditForm({
      judul: exam.judul,
      tingkat: exam.tingkat,
      batasiWaktu: hasLimit,
      durasiMenit: hasLimit ? exam.durasiMenit : 60,
      toleransiMenit: hasLimit ? exam.toleransiMenit : 10,
      minMenit: hasLimit ? exam.minMenit : 30,
      acakSoal: exam.acakSoal,
      acakOpsi: exam.acakOpsi,
      mulaiAt: toLocalInput(exam.mulaiAt),
      selesaiAt: toLocalInput(exam.selesaiAt),
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setEditErr("");
    if (editForm.batasiWaktu && editForm.durasiMenit < 1) {
      setEditErr("Durasi ujian minimal 1 menit.");
      return;
    }
    if (editForm.batasiWaktu && editForm.minMenit > editForm.durasiMenit) {
      setEditErr("Waktu minimal pengerjaan tidak boleh melebihi durasi ujian.");
      return;
    }
    if (editForm.mulaiAt && editForm.selesaiAt && new Date(editForm.mulaiAt) >= new Date(editForm.selesaiAt)) {
      setEditErr("Waktu selesai harus setelah waktu mulai.");
      return;
    }
    setSavingEdit(true);
    try {
      const r = await fetch(`/api/admin/exams/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: editForm.judul,
          tingkat: editForm.tingkat,
          durasiMenit: editForm.batasiWaktu ? editForm.durasiMenit : 0,
          toleransiMenit: editForm.batasiWaktu ? editForm.toleransiMenit : 0,
          minMenit: editForm.batasiWaktu ? editForm.minMenit : 0,
          acakSoal: editForm.acakSoal,
          acakOpsi: editForm.acakOpsi,
          mulaiAt: editForm.mulaiAt ? new Date(editForm.mulaiAt).toISOString() : null,
          selesaiAt: editForm.selesaiAt ? new Date(editForm.selesaiAt).toISOString() : null,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setEditErr(d.error || "Gagal menyimpan perubahan ujian.");
        return;
      }
      setEditTarget(null);
      showToast("Pengaturan ujian berhasil diperbarui.");
      await load(true);
    } finally {
      setSavingEdit(false);
    }
  }

  async function doResetExam(mode: "REOPEN" | "CLEAR") {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const r =
        mode === "REOPEN"
          ? await fetch("/api/admin/rekap", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ examId: resetTarget.id }),
            })
          : await fetch(`/api/admin/rekap?examId=${encodeURIComponent(resetTarget.id)}`, {
              method: "DELETE",
            });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal mereset peserta ujian.");
        setResetTarget(null);
        return;
      }
      const title = resetTarget.judul;
      setResetTarget(null);
      showToast(
        mode === "REOPEN"
          ? `${d.updated ?? 0} sesi peserta "${title}" dibuka ulang (jawaban tetap aman).`
          : `${d.deleted ?? 0} peserta pada "${title}" dikosongkan.`
      );
      await load(true);
    } finally {
      setResetting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/admin/exams/${deleteTarget.id}`, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(d.error || "Gagal menghapus ujian.");
        setDeleteTarget(null);
        return;
      }
      const deletedTitle = deleteTarget.judul;
      setDeleteTarget(null);
      showToast(`Ujian "${deletedTitle}" berhasil dihapus.`);
      await load(true);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            Pelaksanaan Ujian
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a] dark:text-white">
            Manajemen Ujian
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b] dark:text-slate-400">
            Atur jadwal, durasi, status aktif, dan kelola butir soal untuk setiap sesi ujian.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErr("");
            setShowNew(true);
          }}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>Buat Ujian Baru</span>
        </button>
      </div>

      {err && (
        <div className="flex items-center gap-2 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-4 py-3 text-xs font-bold text-[#e11d48]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669] shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: "Total Ujian",
            value: exams.length,
            icon: CalendarDays,
            bg: "border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300",
          },
          {
            label: "Sedang Aktif",
            value: activeCount,
            icon: Activity,
            bg: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300",
          },
          {
            label: "Total Butir Soal",
            value: questionCount,
            icon: BookOpen,
            bg: "border-[#e2e8f0] bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
          },
          {
            label: "Peserta Masuk",
            value: totalSubmissions,
            icon: Users,
            bg: "border-[#fde68a] bg-[#fffbeb] text-[#d97706] dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900"
            >
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${kpi.bg}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#64748b] dark:text-slate-400">
                  {kpi.label}
                </p>
                <p className="text-xl font-extrabold tabular-nums text-[#0f172a] dark:text-white">
                  {kpi.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="grid gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3">
        <CustomSelect
          ariaLabel="Filter Tingkat"
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          value={filterTingkat}
          onChange={setFilterTingkat}
          options={[
            { value: "", label: "Semua Tingkat (X, XI, XII)" },
            { value: "X", label: "Kelas X" },
            { value: "XI", label: "Kelas XI" },
            { value: "XII", label: "Kelas XII" },
          ]}
        />

        <CustomSelect
          ariaLabel="Filter Status"
          buttonClassName="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50 px-3 text-sm font-semibold text-[#0f172a] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: "", label: "Semua Status" },
            { value: "AKTIF", label: "Aktif" },
            { value: "NONAKTIF", label: "Nonaktif" },
          ]}
        />

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul ujian..."
            className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 pl-9 pr-3 text-sm font-medium text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Exam Cards */}
      {loading ? (
        <div className="grid min-h-56 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b] dark:border-slate-800 dark:bg-slate-900">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CalendarDays className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-[#0f172a] dark:text-white">
            {exams.length === 0 ? "Belum ada ujian" : "Tidak ada ujian sesuai filter"}
          </p>
          <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">
            Klik <b>Buat Ujian Baru</b> untuk menambahkan sesi ujian.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((exam) => {
            const hasSchedule = !!(exam.mulaiAt || exam.selesaiAt);
            const scheduleText = hasSchedule
              ? `${exam.mulaiAt ? formatScheduleLabel(exam.mulaiAt) : "Langsung"} – ${exam.selesaiAt ? formatScheduleLabel(exam.selesaiAt) : "Tanpa batas"}`
              : "Manual (tanpa batas jadwal)";

            return (
              <article
                key={exam.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition hover:border-[#0d9488]/60 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div
                    className={`h-1.5 w-full ${
                      exam.isActive ? "bg-[#0d9488]" : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />

                  <div className="p-5">
                    {/* Top Row: Badges + Active Switch */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300">
                          KELAS {exam.tingkat}
                        </span>
                        {exam.isActive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669]" />
                            Aktif
                          </span>
                        ) : (
                          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                            Nonaktif
                          </span>
                        )}
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-[11px] font-bold text-[#0f172a] transition hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <span>{exam.isActive ? "Aktif" : "Mati"}</span>
                        <input
                          type="checkbox"
                          disabled={togglingId === exam.id}
                          checked={exam.isActive}
                          onChange={(e) => toggleActive(exam, e.target.checked)}
                          className="peer sr-only"
                        />
                        <span className="relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-[#0d9488] after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-4 dark:bg-slate-600" />
                      </label>
                    </div>

                    {/* Title & Meta */}
                    <h2 className="mt-3 text-lg font-extrabold tracking-tight text-[#0f172a] dark:text-white">
                      {exam.judul}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#64748b] dark:text-slate-400">
                      {exam._count.questions} butir soal &middot; {exam._count.submissions} peserta masuk
                    </p>

                    {/* Specs Grid */}
                    <div className="mt-4 grid gap-2.5 rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60 sm:grid-cols-2">
                      <div className="flex items-start gap-2">
                        <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                        <div>
                          <p className="font-bold text-[#0f172a] dark:text-slate-200">
                            {exam.durasiMenit > 0 ? `${exam.durasiMenit} menit` : "Tanpa batas waktu"}
                          </p>
                          <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                            {exam.durasiMenit > 0
                              ? `Toleransi ${exam.toleransiMenit} mnt · Min ${exam.minMenit} mnt`
                              : "Selesai kapan saja"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                        <div>
                          <p className="font-bold text-[#0f172a] dark:text-slate-200">Jadwal</p>
                          <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                            {scheduleText}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Randomize Tags */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#64748b] dark:text-slate-400">
                      <Shuffle className="h-3.5 w-3.5 text-slate-400" />
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          exam.acakSoal
                            ? "bg-[#f0fdfa] text-[#0f766e] dark:bg-teal-950/50 dark:text-teal-300"
                            : "bg-slate-100 text-slate-400 line-through dark:bg-slate-800"
                        }`}
                      >
                        Acak Soal
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          exam.acakOpsi
                            ? "bg-[#f0fdfa] text-[#0f766e] dark:bg-teal-950/50 dark:text-teal-300"
                            : "bg-slate-100 text-slate-400 line-through dark:bg-slate-800"
                        }`}
                      >
                        Acak Opsi PG
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f1f5f9] bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(exam)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-3 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] hover:text-[#0f766e] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    {exam._count.submissions > 0 && (
                      <button
                        type="button"
                        onClick={() => setResetTarget(exam)}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300"
                        title="Reset peserta ujian"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exam)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-2.5 text-xs font-bold text-[#e11d48] transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                      title="Hapus ujian"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {exam.isActive && (
                      <Link
                        href={`/admin/monitor?examId=${exam.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] px-3 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100 dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300"
                      >
                        <Activity className="h-3.5 w-3.5" />
                        <span>Monitor</span>
                      </Link>
                    )}
                    <Link
                      href={`/admin/ujian/${exam.id}`}
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0d9488] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
                    >
                      <span>Kelola Soal ({exam._count.questions})</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Buat Ujian Baru */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !creating && setShowNew(false)}
          />
          <form
            onSubmit={createExam}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-widest text-teal-200">
                  Sesi Ujian
                </p>
                <h2 className="text-base font-bold">Buat Ujian Baru</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Judul Ujian / Mata Pelajaran
                </label>
                <input
                  required
                  autoFocus
                  placeholder="Misal: ASWAJA Kelas X"
                  className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3.5 text-sm font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  value={newForm.judul}
                  onChange={(e) => setNewForm({ ...newForm, judul: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Tingkat Kelas Target
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["X", "XI", "XII"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewForm({ ...newForm, tingkat: t })}
                      className={`h-11 rounded-xl border text-xs font-bold transition ${
                        newForm.tingkat === t
                          ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-2 ring-[#0d9488]/20 dark:bg-teal-950/50 dark:text-teal-300"
                          : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      Kelas {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#0f172a] dark:text-white">
                      Batasi Durasi Ujian
                    </p>
                    <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                      Matikan untuk mode latihan / tanpa batas waktu.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={newForm.batasiWaktu}
                    onChange={(e) => setNewForm({ ...newForm, batasiWaktu: e.target.checked })}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-[#0d9488] after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-5 dark:bg-slate-600" />
                </label>

                {newForm.batasiWaktu && (
                  <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-slate-200/70 pt-3 dark:border-slate-700">
                    {[
                      ["durasiMenit", "Durasi (mnt)"],
                      ["toleransiMenit", "Toleransi"],
                      ["minMenit", "Minimal"],
                    ].map(([key, label]) => (
                      <label key={key} className="block text-[11px] font-bold text-[#64748b] dark:text-slate-400">
                        {label}
                        <input
                          type="number"
                          min={key === "durasiMenit" ? 1 : 0}
                          className="mt-1 h-10 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-sm font-extrabold text-[#0f172a] outline-none focus:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          value={newForm[key as "durasiMenit" | "toleransiMenit" | "minMenit"]}
                          onChange={(e) =>
                            setNewForm({ ...newForm, [key]: Number(e.target.value) })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowNew(false)}
                  className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-60"
                >
                  {creating && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>{creating ? "Membuat..." : "Simpan Ujian"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Pengaturan Ujian */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !savingEdit && setEditTarget(null)}
          />
          <form
            onSubmit={saveEdit}
            className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between bg-[#0f766e] px-6 py-4 text-white">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-widest text-teal-200">
                  Edit Pengaturan
                </p>
                <h2 className="text-base font-bold">{editTarget.judul}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {editErr && (
                <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-bold text-[#e11d48]">
                  {editErr}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Judul Ujian
                </label>
                <input
                  required
                  className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-slate-50 px-3.5 text-sm font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  value={editForm.judul}
                  onChange={(e) => setEditForm({ ...editForm, judul: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Tingkat Kelas Target
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["X", "XI", "XII"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditForm({ ...editForm, tingkat: t })}
                      className={`h-10 rounded-xl border text-xs font-bold transition ${
                        editForm.tingkat === t
                          ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-2 ring-[#0d9488]/20 dark:bg-teal-950/50 dark:text-teal-300"
                          : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      Kelas {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#0f172a] dark:text-white">
                      Batasi Durasi Ujian
                    </p>
                    <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                      Matikan agar siswa mengerjakan tanpa batas waktu.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editForm.batasiWaktu}
                    onChange={(e) => setEditForm({ ...editForm, batasiWaktu: e.target.checked })}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-[#0d9488] after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-5 dark:bg-slate-600" />
                </label>

                {editForm.batasiWaktu && (
                  <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-slate-200/70 pt-3 dark:border-slate-700">
                    {[
                      ["durasiMenit", "Durasi (mnt)"],
                      ["toleransiMenit", "Toleransi"],
                      ["minMenit", "Minimal"],
                    ].map(([key, label]) => (
                      <label key={key} className="block text-[11px] font-bold text-[#64748b] dark:text-slate-400">
                        {label}
                        <input
                          type="number"
                          min={key === "durasiMenit" ? 1 : 0}
                          className="mt-1 h-10 w-full rounded-xl border border-[#e2e8f0] bg-white px-3 text-sm font-extrabold text-[#0f172a] outline-none focus:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          value={editForm[key as "durasiMenit" | "toleransiMenit" | "minMenit"]}
                          onChange={(e) =>
                            setEditForm({ ...editForm, [key]: Number(e.target.value) })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                    Jadwal Pelaksanaan (Opsional)
                  </span>
                  {(editForm.mulaiAt || editForm.selesaiAt) && (
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, mulaiAt: "", selesaiAt: "" })}
                      className="text-[11px] font-bold text-[#e11d48] hover:underline"
                    >
                      Kosongkan Jadwal
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[11px] font-bold text-[#64748b] dark:text-slate-400">
                    Waktu Mulai
                    <DateTime24Input
                      value={editForm.mulaiAt}
                      onChange={(val) => setEditForm({ ...editForm, mulaiAt: val })}
                    />
                  </label>
                  <label className="block text-[11px] font-bold text-[#64748b] dark:text-slate-400">
                    Waktu Selesai
                    <DateTime24Input
                      value={editForm.selesaiAt}
                      onChange={(val) => setEditForm({ ...editForm, selesaiAt: val })}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-[#0f172a] dark:text-slate-200">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editForm.acakSoal}
                    onChange={(e) => setEditForm({ ...editForm, acakSoal: e.target.checked })}
                    className="h-4 w-4 accent-[#0d9488]"
                  />
                  Acak urutan soal
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editForm.acakOpsi}
                    onChange={(e) => setEditForm({ ...editForm, acakOpsi: e.target.checked })}
                    className="h-4 w-4 accent-[#0d9488]"
                  />
                  Acak opsi PG
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#f1f5f9] bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditTarget(null)}
                className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white hover:bg-[#0f766e] disabled:opacity-60"
              >
                {savingEdit && <LoaderCircle className="h-4 w-4 animate-spin" />}
                <span>{savingEdit ? "Menyimpan..." : "Simpan Perubahan"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Reset Peserta Ujian */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !resetting && setResetTarget(null)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-[#0f172a] dark:text-white">
              Reset Peserta &ldquo;{resetTarget.judul}&rdquo;
            </h3>
            <p className="mt-1.5 text-xs text-[#64748b] dark:text-slate-400">
              Pilih jenis reset untuk {resetTarget._count.submissions} peserta yang sudah masuk:
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => doResetExam("REOPEN")}
                className="w-full rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] p-3.5 text-left transition hover:bg-teal-100/70 disabled:opacity-60 dark:border-teal-500/30 dark:bg-teal-950/40"
              >
                <p className="text-xs font-extrabold text-[#0f766e] dark:text-teal-300">
                  Reset Sesi (Jawaban Tetap Aman)
                </p>
                <p className="mt-0.5 text-[11px] text-[#0f766e]/80 dark:text-slate-300">
                  Buka ulang semua sesi peserta dan lepas kunci perangkat tanpa menghapus jawaban yang sudah diisi.
                </p>
              </button>

              <button
                type="button"
                disabled={resetting}
                onClick={() => doResetExam("CLEAR")}
                className="w-full rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-3.5 text-left transition hover:bg-rose-100/70 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-950/40"
              >
                <p className="text-xs font-extrabold text-[#e11d48] dark:text-rose-300">
                  Kosongkan Peserta (Hapus Semua Jawaban)
                </p>
                <p className="mt-0.5 text-[11px] text-[#9f1239]/80 dark:text-slate-300">
                  Hapus permanen seluruh sesi, jawaban, dan log pelanggaran peserta agar ujian mulai dari nol lagi.
                </p>
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetTarget(null)}
                className="h-9 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Ujian */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-[#0f172a] dark:text-white">
              Hapus Ujian &ldquo;{deleteTarget.judul}&rdquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748b] dark:text-slate-400">
              {deleteTarget._count.submissions > 0 ? (
                <>
                  Perhatian: Ujian ini sudah memiliki{" "}
                  <b className="text-[#e11d48]">{deleteTarget._count.submissions} peserta</b>.
                  Menghapus ujian akan menghapus seluruh soal dan riwayat nilai peserta di ujian ini (Bank Soal tetap aman).
                </>
              ) : (
                <>
                  Seluruh {deleteTarget._count.questions} soal di ujian ini akan ikut terhapus (koleksi di Bank Soal tetap aman).
                </>
              )}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-xl border border-[#e2e8f0] bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#e11d48] px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                <span>{deleting ? "Menghapus..." : "Ya, Hapus Ujian"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
