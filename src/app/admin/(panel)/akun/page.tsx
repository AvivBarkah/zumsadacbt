"use client";
import { useEffect, useState } from "react";

export default function AkunAdmin() {
  const [username, setUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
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
    const r = await fetch("/api/admin/akun", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, currentPassword, newPassword }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(d.error || "Gagal menyimpan");
    setCurrentPassword("");
    setNewPassword("");
    setMsg("Username / password berhasil diperbarui.");
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-xl font-bold">Pengaturan Akun Admin</h1>
      <form onSubmit={save} className="card space-y-4">
        <div>
          <label className="label">Username</label>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Password Baru (kosongkan jika tidak diganti)</label>
          <input
            type="password"
            className="input"
            placeholder="Opsional"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Password Saat Ini (wajib untuk konfirmasi)</label>
          <input
            type="password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        {err && <p className="rounded bg-red-50 p-2.5 text-sm text-red-600">{err}</p>}
        {msg && <p className="rounded bg-nu-light p-2.5 text-sm text-nu">{msg}</p>}
        <button type="submit" className="btn w-full" disabled={busy}>
          {busy ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </form>
    </div>
  );
}
