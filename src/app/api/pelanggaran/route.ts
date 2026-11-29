import { prisma } from "@/lib/db";
import { loadSession } from "@/lib/session";

export async function POST(req: Request) {
  const s = await loadSession();
  if (!s) return Response.json({ error: "Sesi tidak ada" }, { status: 401 });
  if (s.sub.selesai) return Response.json({ ok: true });
  const b = await req.json().catch(() => ({}));
  const tipe = ["KELUAR", "MUAT_ULANG"].includes(b.tipe) ? b.tipe : null;
  if (!tipe) return Response.json({ error: "tipe" }, { status: 400 });
  const durasi = Math.max(0, Math.min(Number(b.durasi) || 0, 86400));
  await prisma.violation.create({
    data: {
      submissionId: s.sub.id,
      tipe,
      durasi: tipe === "KELUAR" ? durasi : null,
      detail:
        tipe === "KELUAR"
          ? `Meninggalkan halaman ujian selama ${durasi} detik`
          : "Halaman dimuat ulang",
    },
  });
  const keluar = await prisma.violation.count({
    where: { submissionId: s.sub.id, tipe: "KELUAR" },
  });
  return Response.json({ ok: true, keluar });
}
