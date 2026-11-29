"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Kop from "@/components/Kop";
import { Teks } from "@/components/Teks";

type Q = { id: string; no: number; tipe: string; teks: string; opsi: { key: string; teks: string }[] };
type Data = {
  nama: string; kelas: string; judul: string; selesai: boolean;
  serverNow?: number; mulai?: number; durasiMs?: number; toleransiMs?: number; minMs?: number;
  questions?: Q[]; answers?: Record<string, string>;
};

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function Ujian() {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [now, setNow] = useState(0);
  const [warn, setWarn] = useState<{ n: number; durasi: number } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState<"" | "ok" | "err">("");
  const offset = useRef(0);
  const dirty = useRef(false);
  const ansRef = useRef(ans);
  const sent = useRef(false);
  ansRef.current = ans;

  // muat soal
  useEffect(() => {
    fetch("/api/ujian").then(async (r) => {
      if (r.status === 401) return router.replace("/");
      const j: Data = await r.json();
      if (j.selesai) return setD(j);
      offset.current = (j.serverNow || Date.now()) - Date.now();
      const local = JSON.parse(localStorage.getItem("cbt_ans_" + j.mulai) || "{}");
      setAns({ ...local, ...(j.answers || {}) });
      setNow(Date.now() + offset.current);
      setD(j);
      // deteksi refresh
      if (sessionStorage.getItem("cbt_loaded")) {
        fetch("/api/pelanggaran", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipe: "MUAT_ULANG" }) });
      }
      sessionStorage.setItem("cbt_loaded", "1");
    });
  }, [router]);

  const simpan = useCallback(async (kirim = false) => {
    if (!d?.mulai) return null;
    try {
      const r = await fetch("/api/jawab", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: ansRef.current, kirim }),
      });
      const j = await r.json();
      if (r.ok) { dirty.current = false; setSaving("ok"); } else if (!kirim) setSaving("err");
      return { ok: r.ok, ...j };
    } catch { setSaving("err"); return null; }
  }, [d?.mulai]);

  const selesaiKan = useCallback(() => {
    sessionStorage.removeItem("cbt_loaded");
    if (d?.mulai) localStorage.removeItem("cbt_ans_" + d.mulai);
    router.replace("/selesai");
  }, [d?.mulai, router]);

  // timer + autosave berkala
  useEffect(() => {
    if (!d?.mulai) return;
    const t = setInterval(() => setNow(Date.now() + offset.current), 1000);
    const s = setInterval(() => { if (dirty.current) simpan(); }, 15000);
    return () => { clearInterval(t); clearInterval(s); };
  }, [d?.mulai, simpan]);

  // simpan lokal tiap perubahan
  useEffect(() => {
    if (d?.mulai) localStorage.setItem("cbt_ans_" + d.mulai, JSON.stringify(ans));
  }, [ans, d?.mulai]);

  // deteksi keluar halaman
  useEffect(() => {
    if (!d?.mulai) return;
    let leftAt: number | null = null;
    const left = () => { if (leftAt === null) leftAt = Date.now(); };
    const back = async () => {
      if (leftAt === null || document.hidden) return;
      const durasi = Math.round((Date.now() - leftAt) / 1000);
      leftAt = null;
      if (durasi < 1) return;
      const r = await fetch("/api/pelanggaran", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipe: "KELUAR", durasi }) });
      const j = await r.json().catch(() => ({}));
      setWarn({ n: j.keluar || 1, durasi });
    };
    const vis = () => (document.hidden ? left() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", left);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", left);
      window.removeEventListener("focus", back);
    };
  }, [d?.mulai]);

  const endMain = d?.mulai ? d.mulai + (d.durasiMs || 0) : 0;
  const endAll = endMain + (d?.toleransiMs || 0);
  const minReach = d?.mulai ? d.mulai + (d.minMs || 0) : 0;
  const inTol = now > endMain;

  // waktu habis → kirim otomatis
  useEffect(() => {
    if (!d?.mulai || sent.current || !now) return;
    if (now >= endAll) {
      sent.current = true;
      simpan(true).then(() => selesaiKan());
    }
  }, [now, endAll, d?.mulai, simpan, selesaiKan]);

  useEffect(() => { if (d?.selesai) selesaiKan(); }, [d?.selesai, selesaiKan]);

  const answered = useMemo(() => (d?.questions || []).filter((q) => (ans[q.id] || "").trim()).length, [ans, d?.questions]);

  if (!d) return <div className="p-8 text-center text-slate-500">Memuat soal…</div>;
  if (d.selesai) return null;
  const qs = d.questions || [];
  const canSend = now >= minReach;

  async function kirim() {
    const r = await simpan(true);
    if (r?.ok) { sent.current = true; selesaiKan(); }
    else { setConfirm(false); setMsg(r?.error || "Gagal mengirim. Periksa koneksi lalu coba lagi."); }
  }

  const set = (id: string, v: string) => { dirty.current = true; setSaving(""); setAns((a) => ({ ...a, [id]: v })); };
  const lvl = warn ? (warn.n >= 3 ? 3 : warn.n) : 0;

  return (
    <main className="pb-24">
      <Kop judul={false} />
      <div className="sticky top-0 z-20 border-b bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="min-w-0 text-sm">
            <div className="truncate font-bold text-slate-900">{d.nama}</div>
            <div className="truncate text-xs text-slate-500">{d.kelas} · {d.judul}</div>
          </div>
          <div className="shrink-0 text-right">
            <div className={`font-mono text-xl font-bold leading-none sm:text-2xl ${inTol ? "text-red-600" : endMain - now < 300000 ? "text-amber-600" : "text-nu"}`}>
              {mmss(inTol ? endAll - now : endMain - now)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {inTol ? "waktu tambahan" : `${answered}/${qs.length} terjawab`}
              {saving === "ok" && " · tersimpan"}{saving === "err" && " · gagal!"}
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-nu transition-all duration-300"
            style={{ width: `${qs.length ? Math.round((answered / qs.length) * 100) : 0}%` }}
          />
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-3.5 px-3 py-4 sm:space-y-4 sm:px-4">
        {qs.map((q) => (
          <section key={q.id} className="card">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-nu text-xs font-bold text-white">
                  {q.no}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {q.tipe === "PG" ? "Pilihan Ganda" : "Isian / Uraian"}
                </span>
              </div>
              {(ans[q.id] || "").trim() ? (
                <span className="rounded-full bg-nu-light px-2 py-0.5 text-[11px] font-semibold text-nu">
                  Terjawab
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                  Belum dijawab
                </span>
              )}
            </div>
            <div className="min-w-0">
              <Teks className="text-[15px] sm:text-base">{q.teks}</Teks>
              {q.tipe === "PG" ? (
                <div className="mt-3 space-y-2">
                  {q.opsi.map((o, i) => (
                    <label
                      key={o.key}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition active:scale-[0.995] ${
                        ans[q.id] === o.key
                          ? "border-nu bg-nu-light ring-1 ring-nu"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        className="mt-1 h-4 w-4 shrink-0 accent-nu"
                        checked={ans[q.id] === o.key}
                        onChange={() => set(q.id, o.key)}
                      />
                      <span className="shrink-0 font-bold text-slate-700">
                        {String.fromCharCode(65 + i)}.
                      </span>
                      <Teks className="min-w-0 flex-1 text-[15px] sm:text-base">{o.teks}</Teks>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  className="input mt-3 min-h-32 text-base"
                  placeholder="Tulis jawaban Anda di sini…"
                  value={ans[q.id] || ""}
                  onChange={(e) => set(q.id, e.target.value)}
                />
              )}
            </div>
          </section>
        ))}
        {qs.length === 0 && <p className="card text-center text-slate-500">Soal belum tersedia.</p>}

        {msg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{msg}</p>}
        <button className="btn w-full py-3" disabled={!canSend} onClick={() => { setMsg(""); setConfirm(true); }}>
          {canSend ? "Kirim Jawaban" : `Kirim aktif dalam ${mmss(minReach - now)}`}
        </button>
      </div>

      {warn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-md rounded-xl p-6 text-center text-white shadow-2xl ${lvl === 1 ? "bg-amber-500" : lvl === 2 ? "bg-red-600" : "animate-pulse bg-red-700"}`}>
            <div className="text-4xl">⚠️</div>
            <h2 className="mt-2 text-xl font-bold">Peringatan ke-{warn.n}</h2>
            <p className="mt-2">
              Sistem mendeteksi Anda meninggalkan halaman ujian selama {warn.durasi} detik. Aktivitas ini telah dicatat
              {lvl >= 2 ? ` atas nama ${d.nama} (${d.kelas})` : ""}.
            </p>
            {lvl === 3 && <p className="mt-2 font-bold">Tindakan ini akan dilaporkan kepada guru/pengawas.</p>}
            <button className="mt-4 rounded-lg bg-white px-5 py-2 font-semibold text-slate-800" onClick={() => setWarn(null)}>Saya Mengerti</button>
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-sm space-y-3">
            <h2 className="text-lg font-bold">Kirim jawaban?</h2>
            <p className="text-sm">
              Terjawab <b>{answered}</b> dari <b>{qs.length}</b> soal.
              {answered < qs.length && <span className="text-red-600"> Masih ada {qs.length - answered} soal belum dijawab.</span>}
              <br />Setelah dikirim, jawaban tidak dapat diubah.
            </p>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setConfirm(false)}>Kembali</button>
              <button className="btn flex-1" onClick={kirim}>Ya, Kirim</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
