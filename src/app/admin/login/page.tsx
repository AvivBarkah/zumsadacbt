"use client";
import { useState } from "react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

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
      setErr("Tidak dapat terhubung ke server. Pastikan npm run dev masih berjalan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <h1 className="text-xl font-bold">Login Guru / Admin</h1>
        <div>
          <label className="label">Username</label>
          <input
            type="text"
            autoFocus
            autoComplete="username"
            className="input"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            autoComplete="current-password"
            className="input"
            placeholder="Password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </div>
        {err && <p className="rounded bg-red-50 p-2.5 text-sm text-red-600">{err}</p>}
        <button type="submit" className="btn w-full" disabled={busy}>
          {busy ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
    </main>
  );
}
