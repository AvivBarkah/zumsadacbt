"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardCheck, LoaderCircle, Search } from "lucide-react";
import { Teks } from "@/components/Teks";

type Exam = { id: string; judul: string; tingkat: string };
type Soal = { id: string; urutan: number; tipe: string; teks: string; bobot: number };
type Item = {
  submissionId: string;
  nama: string;
  kelas: string;
  noAbsen: number;
  jawaban: string;
  skor: number | null;
};

export default function Koreksi() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState("");
  const [soalList, setSoalList] = useState<Soal[]>([]);
  const [qid, setQid] = useState("");
  const [kelasList, setKelasList] = useState<string[]>([]);
  const [kelas, setKelas] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ soal: { teks: string; bobot: number }; items: Item[] } | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [state, setState] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/admin/exams")
      .then((r) => r.json())
      .then((d) => {
        setExams(d.exams || []);
        if (d.exams?.[0]) setExamId(d.exams[0].id);
      });
    fetch("/api/admin/siswa?kelas=__none__")
      .then((r) => r.json())
      .then((d) => setKelasList(d.kelas || []));
  }, []);

  useEffect(() => {
    if (!examId) return;
    fetch(`/api/admin/exams/${examId}`)
      .then((r) => r.json())
      .then((d) => {
        const isian = (d.exam?.questions || []).filter((q: Soal) => q.tipe === "ISIAN");
        setSoalList(isian);
        setQid(isian[0]?.id || "");
        setKelas("");
      });
  }, [examId]);

  useEffect(() => {
    if (!qid) return setData(null);
    setLoading(true);
    fetch(`/api/admin/koreksi?questionId=${qid}&kelas=${encodeURIComponent(kelas)}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setVals(
          Object.fromEntries(
            (d.items || []).map((i: Item) => [i.submissionId, i.skor == null ? "" : String(i.skor)])
          )
        );
        setState({});
      })
      .finally(() => setLoading(false));
  }, [qid, kelas]);

  async function simpan(sid: string, override?: string) {
    const skorVal = override !== undefined ? override : (vals[sid] ?? "");
    if (override !== undefined) {
      setVals((v) => ({ ...v, [sid]: override }));
    }
    const r = await fetch("/api/admin/koreksi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: qid, submissionId: sid, skor: skorVal }),
    });
    const d = await r.json();
    setState((s) => ({ ...s, [sid]: r.ok ? "ok" : d.error || "Gagal" }));
  }

  const ex = exams.find((e) => e.id === examId);
  const kelasOpt = kelasList.filter(
    (k) => !ex || k.startsWith(ex.tingkat + "-") || k === ex.tingkat
  );

  const items = data?.items || [];
  const doneCount = items.filter((i) => (vals[i.submissionId] ?? "") !== "").length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (onlyPending && (vals[i.submissionId] ?? "") !== "") return false;
      if (q && !i.nama.toLowerCase().includes(q) && !i.kelas.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, onlyPending, search, vals]);

  const maxBobot = data?.soal.bobot ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Penilaian</p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
          Koreksi Jawaban Isian
        </h1>
        <p className="mt-0.5 text-sm text-[#64748b]">
          Nilai jawaban uraian per nomor soal untuk seluruh kelas secara cepat.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="grid gap-2 lg:grid-cols-[minmax(190px,1fr)_160px_165px_minmax(180px,1fr)_auto]">
          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
          >
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.judul}
              </option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
          >
            <option value="">Semua kelas</option>
            {kelasOpt.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-[#e2e8f0] bg-slate-50/70 px-3 text-xs font-bold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            value={qid}
            onChange={(e) => setQid(e.target.value)}
          >
            {soalList.map((s, i) => (
              <option key={s.id} value={s.id}>
                Isian No. {i + 1} (Maks {s.bobot})
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kelas..."
              className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-slate-50/70 pl-9 pr-3 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#0d9488] focus:bg-white"
            />
          </div>

          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] px-3 text-xs font-bold text-[#0f172a] hover:bg-[#f0fdfa]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#0d9488]"
              checked={onlyPending}
              onChange={(e) => setOnlyPending(e.target.checked)}
            />
            Belum dikoreksi
          </label>
        </div>
      </div>

      {soalList.length === 0 && (
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center text-sm text-[#64748b]">
          Belum ada soal isian pada ujian ini.
        </div>
      )}

      {loading ? (
        <div className="grid min-h-48 place-items-center rounded-2xl border border-[#e2e8f0] bg-white text-[#64748b]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0d9488]" />
        </div>
      ) : (
        data && (
          <>
            {/* Soal & Progress Track */}
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              <div className="h-1.5 w-full bg-[#e2e8f0]">
                <div
                  className="h-full bg-[#0d9488] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="p-4 sm:p-5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3 py-0.5 text-xs font-bold text-[#0f766e]">
                    <ClipboardCheck className="h-3.5 w-3.5" /> Skor Maksimal: {maxBobot} poin
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[#64748b]">
                    Terkoreksi <b className="text-[#0d9488]">{doneCount}</b> / {items.length} siswa ({pct}%)
                  </span>
                </div>
                <div className="text-sm text-[#0f172a]">
                  <Teks>{data.soal.teks}</Teks>
                </div>
              </div>
            </div>

            {/* Daftar Jawaban */}
            <div className="space-y-2.5">
              {shown.map((i) => {
                const st = state[i.submissionId];
                const curVal = vals[i.submissionId] ?? "";
                const half = Math.round((maxBobot / 2) * 2) / 2;
                return (
                  <div
                    key={i.submissionId}
                    className="flex flex-col gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] md:flex-row md:items-center"
                  >
                    <div className="md:w-48 md:shrink-0">
                      <p className="text-sm font-bold text-[#0f172a]">{i.nama}</p>
                      <p className="text-xs font-medium text-[#64748b]">
                        {i.kelas} &middot; Absen {i.noAbsen}
                      </p>
                    </div>

                    <div className="min-w-0 flex-1 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 text-sm text-[#0f172a]">
                      {i.jawaban.trim() ? (
                        <Teks>{i.jawaban}</Teks>
                      ) : (
                        <span className="italic text-slate-400">(tidak dijawab)</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:w-64 md:justify-end">
                      <div className="flex items-center gap-1">
                        {[0, half, maxBobot].map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => simpan(i.submissionId, String(preset))}
                            className={`h-8 rounded-lg border px-2.5 text-[11px] font-bold tabular-nums transition ${
                              curVal === String(preset)
                                ? "border-[#0d9488] bg-[#0d9488] text-white"
                                : "border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#0d9488] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={maxBobot}
                          className="h-9 w-20 rounded-xl border border-[#e2e8f0] bg-white px-2.5 text-center text-sm font-extrabold tabular-nums text-[#0f172a] outline-none focus:border-[#0d9488] focus:ring-2 focus:ring-teal-600/15"
                          value={curVal}
                          onChange={(e) =>
                            setVals({ ...vals, [i.submissionId]: e.target.value })
                          }
                          onBlur={() => {
                            const savedVal = i.skor == null ? "" : String(i.skor);
                            if (curVal !== savedVal) simpan(i.submissionId);
                          }}
                        />
                        <span className="text-xs font-semibold tabular-nums text-[#64748b]">
                          / {maxBobot}
                        </span>
                      </div>

                      {st === "ok" && (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#ecfdf5] text-[#059669]">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                      {st && st !== "ok" && (
                        <span className="text-xs font-bold text-[#e11d48]">{st}</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {shown.length === 0 && (
                <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center text-sm text-[#64748b]">
                  Tidak ada jawaban yang sesuai dengan filter.
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  );
}
