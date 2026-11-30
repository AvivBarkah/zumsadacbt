"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: pw }),
      });
      if (r.ok) {
        window.location.href = "/admin/rekap";
        return;
      }
      const d = await r.json().catch(() => ({}));
      setErr(d.error || `Gagal login (status ${r.status})`);
    } catch {
      setErr("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#edf3f1] p-3 sm:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1180px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(15,23,42,.12)] lg:grid-cols-[1.08fr_.92fr]">
        <section className="relative hidden min-h-[620px] overflow-hidden bg-[#092f2d] p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
          <div className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute bottom-[-140px] right-[-80px] h-96 w-96 rounded-full bg-emerald-300/10 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-white text-sm font-extrabold text-[#0f766e]">NU</div>
            <div>
              <p className="text-sm font-extrabold">Zumsada CBT</p>
              <p className="text-xs text-teal-100/75">Workspace Guru</p>
            </div>
          </div>

          <div className="relative z-10 max-w-lg">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1.5 text-xs font-semibold text-teal-100">
              <ShieldCheck className="h-4 w-4" />
              Ruang kerja ujian sekolah
            </div>
            <h1 className="max-w-md text-4xl font-extrabold leading-[1.12] tracking-tight">Kelola ujian, koreksi, dan nilai dalam satu ruang.</h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-teal-50/75">Susun soal pilihan ganda maupun isian, pantau peserta, dan lihat hasil kelas tanpa berpindah aplikasi.</p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-xs text-teal-100/65">
            <div><b className="block text-lg text-white">1</b>Saldo soal terpusat</div>
            <div><b className="block text-lg text-white">2</b>Rekap otomatis</div>
            <div><b className="block text-lg text-white">3</b>Koreksi terarah</div>
          </div>
        </section>

        <section className="flex min-h-[620px] items-center justify-center px-5 py-10 sm:px-12">
          <form onSubmit={submit} className="w-full max-w-[380px]">
            <div className="mb-8 lg:hidden">
              <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-[#0f766e] text-sm font-extrabold text-white">NU</div>
              <p className="text-xs font-bold uppercase text-teal-700">Zumsada CBT</p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#0f766e]">Akses Guru</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Masuk ke workspace</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Gunakan akun guru atau administrator yang telah disiapkan.</p>
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">Username</label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="text" autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10" placeholder="Masukkan username" />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">Password</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type={showPassword ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-11 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10" placeholder="Masukkan password" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {err && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-semibold leading-5 text-red-700" role="alert">{err}</div>}

              <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(15,118,110,.22)] transition hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <span>Masuk ke workspace</span>}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>

            <p className="mt-8 text-center text-[11.5px] text-slate-400">Zumsada CBT · SMKS NU 2 Kedungpring</p>
          </form>
        </section>
      </div>
    </main>
  );
}
