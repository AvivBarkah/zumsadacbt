"use client";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button className="rounded px-3 py-1.5 text-sm hover:bg-white/20" onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); router.replace("/admin/login"); }}>
      Keluar
    </button>
  );
}
