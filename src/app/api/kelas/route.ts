import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { tingkatOf } from "@/lib/util";

export const dynamic = "force-dynamic";

const getKelasListCached = unstable_cache(
  async () => {
    const rows = await prisma.student.groupBy({ by: ["ruangKelas"] });
    return rows
      .map((r) => r.ruangKelas)
      .filter((k) => ["X", "XI", "XII"].includes(tingkatOf(k) || ""))
      .sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  },
  ["kelas-list"],
  { tags: ["kelas-list"], revalidate: 3600 }
);

const getActiveExamsCached = unstable_cache(
  async () =>
    prisma.exam.findMany({
      where: { isActive: true },
      select: {
        id: true,
        tingkat: true,
        judul: true,
        durasiMenit: true,
        minMenit: true,
        antiCheat: true,
        mulaiAt: true,
        selesaiAt: true,
        _count: { select: { questions: true } },
      },
      orderBy: [{ mulaiAt: "asc" }, { createdAt: "asc" }],
    }),
  ["active-exams-list"],
  { tags: ["exams-active"], revalidate: 300 }
);

// Daftar kelas X, XI, XII + info ujian aktif per tingkat.
export async function GET() {
  const [kelas, rawExams] = await Promise.all([
    getKelasListCached(),
    getActiveExamsCached(),
  ]);

  const now = Date.now();
  const exams = rawExams
    .filter((e) => {
      if (e.mulaiAt && new Date(e.mulaiAt).getTime() > now) return false;
      if (e.selesaiAt && new Date(e.selesaiAt).getTime() < now) return false;
      return true;
    })
    .map(({ mulaiAt: _m, selesaiAt: _s, ...rest }) => rest);

  return Response.json({ kelas, exams });
}
