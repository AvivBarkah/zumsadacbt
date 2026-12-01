import { prisma } from "@/lib/db";
import { loadSessionLight } from "@/lib/session";

const ALLOWED = new Set([
  "KELUAR",
  "MUAT_ULANG",
  "SPLIT_SCREEN",
  "KELUAR_FULLSCREEN",
  "COPY_PASTE",
  "TOMBOL_BACK",
]);

export async function POST(req: Request) {
  const s = await loadSessionLight();
  if (!s) return Response.json({ error: "Sesi tidak ada" }, { status: 401 });
  if (s.sub.selesai) return Response.json({ ok: true });

  const b = await req.json().catch(() => ({}));
  const tipe = ALLOWED.has(b.tipe) ? String(b.tipe) : null;
  if (!tipe) return Response.json({ error: "tipe tidak valid" }, { status: 400 });
  if (!s.exam.antiCheat.includes(tipe)) {
    return Response.json({ ok: true, ignored: true });
  }

  const durasi = Math.max(0, Math.min(Number(b.durasi) || 0, 86400));
  const detailMap: Record<string, string> = {
    KELUAR: `Meninggalkan halaman ujian selama ${durasi} detik`,
    MUAT_ULANG: "Halaman dimuat ulang",
    SPLIT_SCREEN: "Menggunakan mode layar terbagi (Split Screen)",
    KELUAR_FULLSCREEN: "Keluar dari mode layar penuh",
    COPY_PASTE: "Mencoba salin / tempel / klik kanan",
    TOMBOL_BACK: "Menekan tombol Kembali (Back) browser",
  };

  await prisma.violation.create({
    data: {
      submissionId: s.sub.id,
      tipe,
      durasi: tipe === "KELUAR" ? durasi : null,
      detail: detailMap[tipe],
    },
  });

  const total = await prisma.violation.count({
    where: {
      submissionId: s.sub.id,
      tipe: tipe === "KELUAR" ? "KELUAR" : undefined,
    },
  });

  return Response.json({ ok: true, count: total });
}
