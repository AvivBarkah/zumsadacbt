"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileQuestion,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Shuffle,
  Users,
  X,
} from "lucide-react";

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

const ANTI_CHEAT_OPTIONS = [
  { key: "KELUAR", label: "Pindah Tab / Aplikasi" },
  { key: "SPLIT_SCREEN", label: "Layar Terbagi" },
  { key: "KELUAR_FULLSCREEN", label: "Mode Layar Penuh" },
  { key: "COPY_PASTE", label: "Blokir Salin / Tempel" },
  { key: "TOMBOL_BACK", label: "Blokir Tombol Kembali" },
] as const;

/** Input tanggal + jam 24 jam (HH:mm) yang selalu konsisten tanpa format AM/PM. */
function DateTime24Input({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const datePart = value ? value.slice(0, 10) : "";
  const timePart = value && value.includes("T") ? value.slice(11, 16) : "";
  const hour = timePart ? timePart.slice(0, 2) : "07";
  const minute = timePart ? timePart.slice(3, 5) : "00";

  const todayLocal = () => {
    const now = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  };

  return (
    <div className="mt-1 flex items-center gap-1.5">
      <input
        type="date"
        className="h-10 min-w-0 flex-1 rounded-xl border border-[#e2e8f0] bg-white px-2.5 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488]"
        value={datePart}
        onChange={(e) => {
          const d = e.target.value;
          onChange(d ? `${d}T${hour}:${minute}` : "");
        }}
      />
      <div className="flex h-10 shrink-0 items-center gap-0.5 rounded-xl border border-[#e2e8f0] bg-white px-2 text-xs font-semibold text-[#0f172a] focus-within:border-[#0d9488]">
        <select
          aria-label="Jam (24 jam)"
          className="cursor-pointer bg-transparent font-mono outline-none"
          value={hour}
          onChange={(e) => onChange(`${datePart || todayLocal()}T${e.target.value}:${minute}`)}
        >
          {HOURS_24.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="text-[#64748b]">:</span>
        <select
          aria-label="Menit"
          className="cursor-pointer bg-transparent font-mono outline-none"
          value={minute}
          onChange={(e) => onChange(`${datePart || todayLocal()}T${hour}:${e.target.value}`)}
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

type Exam = {
  id: string;
  judul: string;
  tingkat: string;
  durasiMenit: number;
  toleransiMenit: number;
  minMenit: number;
  acakSoal: boolean;
  acakOpsi: boolean;
  antiCheat: string[];
  isActive: boolean;
  mulaiAt: string | null;
  selesaiAt: string | null;
  _count: { questions: number; submissions: number };
};

function toLocalInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function UjianList() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [savingScheduleId, setSavingScheduleId] = useState<string | null>(null);
  const [feedbackModal, setFeedbackModal] = useState<{
    kind: "success" | "error";
    title: string;
    subtitle: string;
    details?: { label: string; value: string }[];
  } | null>(null);
  const [scheduleDraft, setScheduleDraft] = useState<
    Record<string, { mulaiAt: string; selesaiAt: string }>
  >({});

  // Modal buat ujian baru
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    judul: "",
    tingkat: "XI" as "XI" | "XII",
    durasiMenit: 60,
    toleransiMenit: 10,
    minMenit: 30,
  });

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const r = await fetch("/api/admin/exams");
      const d = await r.json();
      const nextExams = d.exams || [];
      setExams(nextExams);
      setScheduleDraft(
        Object.fromEntries(
          nextExams.map((exam: Exam) => [
            exam.id,
            {
              mulaiAt: toLocalInput(exam.mulaiAt),
              selesaiAt: toLocalInput(exam.selesaiAt),
            },
          ])
        )
      );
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

  async function patch(id: string, data: Partial<Exam>, opts?: { silent?: boolean }) {
    setError("");
    const r = await fetch(`/api/admin/exams/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = d.error || "Perubahan belum dapat disimpan";
      setFeedbackModal({
        kind: "error",
        title: "Gagal Menyimpan",
        subtitle: msg,
      });
      await load(true);
      return false;
    }
    if (!opts?.silent) {
      setSaved("Perubahan tersimpan");
      window.setTimeout(() => setSaved(""), 2000);
    }
    await load(true);
    return true;
  }

  const fmtJadwal = (val: string) => {
    if (!val) return "Tidak dibatasi";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "Tidak dibatasi";
    return (
      d.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " WIB"
    );
  };

  const upd = (id: string, key: keyof Exam, value: unknown) =>
    setExams((items) =>
      items.map((item) => (item.id === id ? { ...item, [key]: value } : item))
    );

  function updSchedule(id: string, key: "mulaiAt" | "selesaiAt", value: string) {
    setScheduleDraft((draft) => ({
      ...draft,
      [id]: {
        mulaiAt: draft[id]?.mulaiAt ?? "",
        selesaiAt: draft[id]?.selesaiAt ?? "",
        [key]: value,
      },
    }));
  }

  async function saveSchedule(exam: Exam) {
    const draft = scheduleDraft[exam.id];
    if (!draft || savingScheduleId) return;
    setSavingScheduleId(exam.id);
    const ok = await patch(
      exam.id,
      {
        mulaiAt: draft.mulaiAt ? new Date(draft.mulaiAt).toISOString() : null,
        selesaiAt: draft.selesaiAt ? new Date(draft.selesaiAt).toISOString() : null,
      },
      { silent: true }
    );
    setSavingScheduleId(null);
    if (ok) {
      setFeedbackModal({
        kind: "success",
        title: "Jadwal Pelaksanaan Disimpan",
        subtitle: `Kelas ${exam.tingkat} — ${exam.judul}`,
        details: [
          { label: "Waktu Mulai", value: fmtJadwal(draft.mulaiAt) },
          { label: "Waktu Selesai", value: fmtJadwal(draft.selesaiAt) },
        ],
      });
    }
  }

  async function kosongkanJadwal(exam: Exam) {
    if (savingScheduleId) return;
    setSavingScheduleId(exam.id);
    const ok = await patch(exam.id, { mulaiAt: null, selesaiAt: null }, { silent: true });
    setSavingScheduleId(null);
    if (ok) {
      setFeedbackModal({
        kind: "success",
        title: "Jadwal Pelaksanaan Dikosongkan",
        subtitle: `Kelas ${exam.tingkat} — ${exam.judul}`,
        details: [
          { label: "Status Akses", value: "Terbuka kapan saja selama ujian aktif" },
        ],
      });
    }
  }

  async function createExam(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const r = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(d.error || "Gagal membuat ujian");
        return;
      }
      setShowNew(false);
      setNewForm({ judul: "", tingkat: "XI", durasiMenit: 60, toleransiMenit: 10, minMenit: 30 });
      setSaved("Ujian baru berhasil dibuat");
      window.setTimeout(() => setSaved(""), 2000);
      await load(true);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            Perencanaan
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Ujian &amp; Bank Soal
          </h1>
          <p className="mt-0.5 text-sm text-[#64748b]">
            Atur status aktif, jadwal, durasi pengerjaan, dan kelola butir soal.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-[0_4px_12px_rgba(13,148,136,0.3)] transition active:scale-[0.99]"
          style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
        >
          <Plus className="h-4 w-4" />
          <span>Ujian Baru</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            label: "Ujian Aktif",
            value: `${activeCount} / ${exams.length}`,
            icon: CalendarDays,
            bg: "border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]",
          },
          {
            label: "Total Butir Soal",
            value: questionCount,
            icon: FileQuestion,
            bg: "border-[#a7f3d0] bg-[#ecfdf5] text-[#059669]",
          },
          {
            label: "Peserta Masuk",
            value: totalSubmissions,
            icon: Users,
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

      {/* Floating Toast (Auto-save ringan tanpa menggeser layout) */}
      {saved && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#059669] shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saved}</span>
        </div>
      )}

      {/* Exam Cards */}
      {loading ? (
        <div className="grid min-h-52 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : (
        <div className="space-y-4">
          {exams.map((exam) => {
            const draft = scheduleDraft[exam.id] || { mulaiAt: "", selesaiAt: "" };
            const hasSchedule = Boolean(draft.mulaiAt || draft.selesaiAt);
            return (
              <article
                key={exam.id}
                className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
              >
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: exam.isActive
                      ? "linear-gradient(90deg, #0d9488, #14b8a6, #059669)"
                      : "#e2e8f0",
                  }}
                />

                {/* Card Header */}
                <div className="flex flex-col gap-4 border-b border-[#f1f5f9] p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0f766e]">
                        KELAS {exam.tingkat}
                      </span>
                      {exam.isActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669]" />
                          Aktif (Siswa bisa masuk)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                          Nonaktif
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#64748b]">
                        &bull; {exam._count.questions} soal &bull; {exam._count.submissions} peserta
                      </span>
                    </div>

                    <div className="group relative max-w-xl">
                      <input
                        data-exam-title={exam.id}
                        className="w-full rounded-xl border border-transparent bg-transparent py-1 pr-8 text-lg font-extrabold text-[#0f172a] outline-none transition hover:border-slate-200 hover:bg-slate-50/60 focus:border-[#0d9488] focus:bg-white focus:px-3"
                        value={exam.judul}
                        onChange={(event) => upd(exam.id, "judul", event.target.value)}
                        onBlur={() => patch(exam.id, { judul: exam.judul })}
                      />
                      <Pencil className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300 transition group-hover:text-slate-500" />
                    </div>
                  </div>

                  {/* Active Toggle */}
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 text-xs font-bold text-[#0f172a] transition hover:border-[#0d9488] md:min-w-[185px]">
                    <span>Aktifkan Ujian</span>
                    <input
                      type="checkbox"
                      checked={exam.isActive}
                      onChange={(event) => patch(exam.id, { isActive: event.target.checked })}
                      className="peer sr-only"
                    />
                    <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-[#0d9488] after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {/* Settings Body */}
                <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-2">
                  {/* Jadwal Pelaksanaan */}
                  <div className="flex flex-col rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5">
                    <div className="mb-3 flex min-h-[28px] flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                        <CalendarDays className="h-4 w-4" /> Jadwal Pelaksanaan
                      </p>
                      <div className="flex items-center gap-1.5">
                        {hasSchedule && (
                          <button
                            type="button"
                            disabled={savingScheduleId === exam.id}
                            onClick={() => kosongkanJadwal(exam)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          >
                            Kosongkan
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingScheduleId === exam.id}
                          onClick={() => saveSchedule(exam)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#ccfbf1] bg-[#f0fdfa] px-2.5 py-1 text-[11px] font-bold text-[#0f766e] transition hover:bg-teal-100 disabled:opacity-60"
                        >
                          {savingScheduleId === exam.id ? (
                            <LoaderCircle className="h-3 w-3 animate-spin" />
                          ) : (
                            <Save className="h-3 w-3" />
                          )}
                          <span>{savingScheduleId === exam.id ? "Menyimpan..." : "Simpan Jadwal"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-[11px] font-bold text-[#64748b]">
                        Waktu Mulai
                        <DateTime24Input
                          value={draft.mulaiAt}
                          onChange={(val) => updSchedule(exam.id, "mulaiAt", val)}
                        />
                      </label>
                      <label className="block text-[11px] font-bold text-[#64748b]">
                        Waktu Selesai
                        <DateTime24Input
                          value={draft.selesaiAt}
                          onChange={(val) => updSchedule(exam.id, "selesaiAt", val)}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Waktu Pengerjaan */}
                  <div className="flex flex-col rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5">
                    <div className="mb-3 flex min-h-[28px] items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                        <Clock3 className="h-4 w-4" /> Waktu Pengerjaan
                      </p>
                      <span className="text-[11px] text-[#64748b]">Otomatis tersimpan</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ["durasiMenit", "Durasi"],
                          ["toleransiMenit", "Toleransi"],
                          ["minMenit", "Minimal"],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] font-bold text-[#64748b]">
                          {label}
                          <div className="mt-1 flex h-10 items-center rounded-xl border border-[#e2e8f0] bg-white px-2.5 focus-within:border-[#0d9488]">
                            <input
                              type="number"
                              min={0}
                              className="min-w-0 flex-1 bg-transparent text-sm font-extrabold tabular-nums text-[#0f172a] outline-none"
                              value={exam[key]}
                              onChange={(event) =>
                                upd(exam.id, key, Number(event.target.value))
                              }
                              onBlur={() => patch(exam.id, { [key]: exam[key] })}
                            />
                            <span className="text-[10.5px] font-semibold text-slate-400">mnt</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pengawasan Anti-Cheat (Per Kasus) */}
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                  <div className="rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-3.5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                        <ShieldCheck className="h-4 w-4" /> Pengawasan Anti-Cheat
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const allKeys = ANTI_CHEAT_OPTIONS.map((o) => o.key);
                            const allOn = allKeys.every((k) => exam.antiCheat?.includes(k));
                            const next = allOn ? [] : allKeys;
                            upd(exam.id, "antiCheat", next);
                            patch(exam.id, { antiCheat: next });
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                          {ANTI_CHEAT_OPTIONS.every((o) => exam.antiCheat?.includes(o.key))
                            ? "Matikan Semua"
                            : "Aktifkan Semua"}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {ANTI_CHEAT_OPTIONS.map((opt) => {
                        const active = exam.antiCheat?.includes(opt.key) ?? true;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              const current = exam.antiCheat || [];
                              const next = active
                                ? current.filter((k) => k !== opt.key)
                                : [...current, opt.key];
                              upd(exam.id, "antiCheat", next);
                              patch(exam.id, { antiCheat: next });
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                              active
                                ? "border-[#0d9488]/60 bg-[#f0fdfa] text-[#0f766e]"
                                : "border-[#e2e8f0] bg-white text-slate-400 hover:text-slate-600"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                active ? "bg-[#0d9488]" : "bg-slate-300"
                              }`}
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="flex flex-col gap-3 border-t border-[#f1f5f9] bg-slate-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#64748b]">
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <Shuffle className="h-3.5 w-3.5" /> Pengacakan:
                    </span>
                    <label className="flex cursor-pointer items-center gap-2 text-[#0f172a]">
                      <input
                        type="checkbox"
                        checked={exam.acakSoal}
                        onChange={(event) =>
                          patch(exam.id, { acakSoal: event.target.checked })
                        }
                        className="h-4 w-4 accent-[#0d9488]"
                      />
                      Acak urutan soal
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-[#0f172a]">
                      <input
                        type="checkbox"
                        checked={exam.acakOpsi}
                        onChange={(event) =>
                          patch(exam.id, { acakOpsi: event.target.checked })
                        }
                        className="h-4 w-4 accent-[#0d9488]"
                      />
                      Acak opsi PG
                    </label>
                  </div>

                  <Link
                    href={`/admin/ujian/${exam.id}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-[0_4px_12px_rgba(13,148,136,0.25)] transition active:scale-[0.99]"
                    style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
                  >
                    <span>Kelola Soal ({exam._count.questions})</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Ujian Baru */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !creating && setShowNew(false)}
          />
          <form
            onSubmit={createExam}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl"
          >
            <div
              className="flex items-center justify-between px-6 py-4 text-white"
              style={{ background: "linear-gradient(135deg, #042f2e, #0d9488)" }}
            >
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-widest text-teal-200">
                  ASAS Ganjil 2026/2027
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
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Judul Ujian / Mata Pelajaran
                </label>
                <input
                  required
                  autoFocus
                  placeholder="Misal: Fiqih / Qurdits Kelas XI"
                  className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3.5 text-sm font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
                  value={newForm.judul}
                  onChange={(e) => setNewForm({ ...newForm, judul: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Tingkat Kelas Target
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(["XI", "XII"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewForm({ ...newForm, tingkat: t })}
                      className={`h-11 rounded-xl border text-sm font-bold transition ${
                        newForm.tingkat === t
                          ? "border-[#0d9488] bg-[#f0fdfa] text-[#0f766e] ring-2 ring-[#0d9488]/20"
                          : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Kelas {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="text-[11px] font-bold text-[#64748b]">
                  Durasi (mnt)
                  <input
                    type="number"
                    min={1}
                    className="mt-1 h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-sm font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
                    value={newForm.durasiMenit}
                    onChange={(e) =>
                      setNewForm({ ...newForm, durasiMenit: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="text-[11px] font-bold text-[#64748b]">
                  Toleransi (mnt)
                  <input
                    type="number"
                    min={0}
                    className="mt-1 h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-sm font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
                    value={newForm.toleransiMenit}
                    onChange={(e) =>
                      setNewForm({ ...newForm, toleransiMenit: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="text-[11px] font-bold text-[#64748b]">
                  Minimal (mnt)
                  <input
                    type="number"
                    min={0}
                    className="mt-1 h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-sm font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
                    value={newForm.minMenit}
                    onChange={(e) =>
                      setNewForm({ ...newForm, minMenit: Number(e.target.value) })
                    }
                  />
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowNew(false)}
                  className="h-11 flex-1 rounded-xl border border-[#e2e8f0] text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-md disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
                >
                  {creating && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>{creating ? "Menyimpan..." : "Buat Ujian"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL KONFIRMASI JADWAL / STATUS */}
      {feedbackModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setFeedbackModal(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-6 py-4 text-white"
              style={{
                background:
                  feedbackModal.kind === "error"
                    ? "linear-gradient(135deg, #9f1239, #e11d48)"
                    : "linear-gradient(135deg, #042f2e, #0d9488)",
              }}
            >
              <div className="flex items-center gap-2.5">
                {feedbackModal.kind === "error" ? (
                  <AlertCircle className="h-5 w-5 text-rose-100" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-teal-200" />
                )}
                <h2 className="text-base font-bold">{feedbackModal.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackModal(null)}
                className="rounded-lg p-1 text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm font-semibold text-[#0f172a]">{feedbackModal.subtitle}</p>

              {feedbackModal.details && feedbackModal.details.length > 0 && (
                <div className="mt-4 divide-y divide-dashed divide-slate-200 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-1 text-xs">
                  {feedbackModal.details.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3 py-2.5">
                      <span className="text-[#64748b]">{item.label}</span>
                      <span className="text-right font-bold text-[#0f766e]">{item.value}</span>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setFeedbackModal(null)}
                className="mt-5 flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold text-white shadow-md transition active:scale-[0.99]"
                style={{
                  background:
                    feedbackModal.kind === "error"
                      ? "linear-gradient(135deg, #e11d48, #be123c)"
                      : "linear-gradient(135deg, #0d9488, #14b8a6)",
                }}
              >
                Oke, Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
