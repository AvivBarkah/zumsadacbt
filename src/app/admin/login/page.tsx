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
        window.location.href = "/admin/dashboard";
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
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] lg:grid lg:grid-cols-12">
      {/* Left Panel (matching student login dark teal gradient) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-b from-[#042f2e] via-[#0a3f3e] to-[#042423] p-10 text-white lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <div
            className="grid h-11 w-11 place-items-center rounded-xl text-xs font-extrabold tracking-wider text-white shadow-md ring-1 ring-white/15"
            style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
          >
            CBT
          </div>
          <div>
            <p className="text-sm font-bold">Zumsada CBT</p>
            <p className="text-xs text-teal-200/75">SMKS NU 2 Kedungpring</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold text-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Workspace Guru &amp; Panitia</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
            Kelola ujian, koreksi, dan{" "}
            <span className="bg-gradient-to-r from-teal-200 via-emerald-200 to-amber-200 bg-clip-text text-transparent">
              rekap nilai.
            </span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-teal-100/75">
            Pantau peserta aktif secara real-time, periksa jawaban uraian lebih cepat, dan unduh hasil kelas dalam satu ruang.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-teal-200/60">
          <span className="inline-flex items-center gap-1.5 text-teal-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            ASAS Ganjil 2026/2027
          </span>
          <span>SMKS NU 2 Kedungpring</span>
        </div>
      </aside>

      {/* Right Login Card */}
      <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
            <div
              className="h-1.5 w-full"
              style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
            />

            <div className="p-6 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tracking-wider text-white shadow-sm"
                  style={{ background: "linear-gradient(135deg, #0d9488, #0f766e)" }}
                >
                  CBT
                </div>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-[#0f172a] sm:text-xl">
                    Login Guru / Admin
                  </h2>
                  <p className="text-xs text-[#64748b]">
                    Masuk ke Workspace Guru SMKS NU 2 Kedungpring
                  </p>
                </div>
              </div>

              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Username
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      autoFocus
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      placeholder="Masukkan username"
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/70 py-3 pl-10 pr-3.5 text-sm font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-[#0d9488] focus:bg-white focus:ring-4 focus:ring-teal-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={pw}
                      onChange={(e) => setPw(e.target.value)}
                      required
                      placeholder="Masukkan password"
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/70 py-3 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-[#0d9488] focus:bg-white focus:ring-4 focus:ring-teal-600/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {err && (
                  <div
                    className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-semibold text-[#e11d48]"
                    role="alert"
                  >
                    {err}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition active:scale-[0.99] disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
                >
                  {busy ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Masuk ke Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
