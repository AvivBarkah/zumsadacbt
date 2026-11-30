"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

export default function AkunAdmin() {
  const [username, setUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showCur, setShowCur] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/akun")
      .then((r) => r.json())
      .then((d) => {
        if (d.admin?.username) setUsername(d.admin.username);
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      const r = await fetch("/api/admin/akun", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, currentPassword, newPassword }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setErr(d.error || "Gagal menyimpan");
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Username dan password berhasil diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200/90 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm font-medium text-[#0f172a] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-[#0d9488] focus:bg-white focus:ring-4 focus:ring-teal-600/15";

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Keamanan</p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
          Pengaturan Akun
        </h1>
        <p className="mt-0.5 text-sm text-[#64748b]">
          Ubah username atau password akses Workspace Guru.
        </p>
      </div>

      <form
        onSubmit={save}
        className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
      >
        <div
          className="h-1.5 w-full"
          style={{ background: "linear-gradient(90deg, #0d9488, #14b8a6, #059669)" }}
        />

        <div className="flex items-center gap-3 border-b border-[#f1f5f9] px-6 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-[#0f766e]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0f172a]">Kredensial Administrator</p>
            <p className="text-xs text-[#64748b]">Tersimpan terenkripsi di database Neon</p>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Username
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className={inputClass}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Password Baru <span className="font-normal lowercase text-slate-400">(opsional)</span>
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showNew ? "text" : "password"}
                className={inputClass}
                placeholder="Kosongkan jika tidak diganti"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="border-t border-[#f1f5f9] pt-4">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Password Saat Ini <span className="text-[#e11d48]">*</span>
            </label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showCur ? "text" : "password"}
                className={inputClass}
                placeholder="Masukkan password saat ini untuk konfirmasi"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowCur((v) => !v)}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                {showCur ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {err && (
            <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-semibold text-[#e11d48]">
              {err}
            </div>
          )}
          {msg && (
            <div className="rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-3.5 py-2.5 text-xs font-semibold text-[#059669]">
              {msg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] transition active:scale-[0.99] disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #0d9488, #14b8a6)" }}
          >
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
            <span>{busy ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
