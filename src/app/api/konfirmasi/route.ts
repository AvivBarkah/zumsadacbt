import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const examId = searchParams.get("examId")?.trim();
  const tingkat = searchParams.get("tingkat")?.trim();

  const now = new Date();
  const exam = await prisma.exam.findFirst({
    where: {
      ...(examId ? { id: examId } : {}),
      ...(tingkat ? { tingkat } : {}),
      isActive: true,
      AND: [
        { OR: [{ mulaiAt: null }, { mulaiAt: { lte: now } }] },
        { OR: [{ selesaiAt: null }, { selesaiAt: { gte: now } }] },
      ],
    },
    include: {
      questions: { select: { tipe: true } },
    },
    orderBy: [{ mulaiAt: "asc" }, { createdAt: "asc" }],
  });

  if (!exam) {
    return Response.json(
      { error: "Ujian aktif tidak ditemukan atau jadwalnya sudah berakhir." },
      { status: 404 }
    );
  }

  const pgCount = exam.questions.filter((q) => q.tipe === "PG").length;
  const isianCount = exam.questions.length - pgCount;

  return Response.json({
    exam: {
      id: exam.id,
      judul: exam.judul,
      tingkat: exam.tingkat,
      durasiMenit: exam.durasiMenit,
      toleransiMenit: exam.toleransiMenit,
      minMenit: exam.minMenit,
      totalSoal: exam.questions.length,
      pgCount,
      isianCount,
      antiCheat: exam.antiCheat,
    },
  });
}
