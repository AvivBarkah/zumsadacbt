import { prisma } from "@/lib/db";
import { tingkatOf } from "@/lib/util";

export const dynamic = "force-dynamic";

// Daftar kelas X, XI, XII + info ujian aktif per tingkat.
export async function GET() {
  const rows = await prisma.student.groupBy({ by: ["ruangKelas"] });
  const kelas = rows
    .map((r) => r.ruangKelas)
    .filter((k) => ["X", "XI", "XII"].includes(tingkatOf(k) || ""))
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  const now = new Date();
  const exams = await prisma.exam.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ mulaiAt: null }, { mulaiAt: { lte: now } }] },
        { OR: [{ selesaiAt: null }, { selesaiAt: { gte: now } }] },
      ],
    },
    select: {
      id: true,
      tingkat: true,
      judul: true,
      durasiMenit: true,
      minMenit: true,
      antiCheat: true,
      _count: { select: { questions: true } },
    },
    orderBy: [{ mulaiAt: "asc" }, { createdAt: "asc" }],
  });
  return Response.json({ kelas, exams });
}
