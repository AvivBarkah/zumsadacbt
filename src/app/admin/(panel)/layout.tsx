import { redirect } from "next/navigation";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const nav = [
    ["/admin/rekap", "Rekap & Pelanggaran"],
    ["/admin/koreksi", "Koreksi Isian"],
    ["/admin/ujian", "Ujian & Soal"],
    ["/admin/siswa", "Data Siswa"],
    ["/admin/akun", "Akun"],
  ];
  return (
    <div>
      <nav className="no-print border-b bg-nu text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-2">
          <span className="mr-3 font-bold">CBT Admin</span>
          {nav.map(([h, t]) => (
            <Link key={h} href={h} className="rounded px-3 py-1.5 text-sm hover:bg-white/20">{t}</Link>
          ))}
          <span className="flex-1" />
          <LogoutButton />
        </div>
      </nav>
      <div className="mx-auto max-w-6xl p-4">{children}</div>
    </div>
  );
}
