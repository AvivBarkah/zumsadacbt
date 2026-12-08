import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const Body = z.object({
  bankId: z.string().min(1),
  questionIds: z.array(z.string()).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: examId } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "Data import dari bank soal tidak valid" }, { status: 400 });
  }

  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true } });
  if (!exam) return Response.json({ error: "Ujian tidak ditemukan" }, { status: 404 });

  const { bankId, questionIds } = parsed.data;
  const source = await prisma.bankQuestion.findMany({
    where: {
      bankId,
      ...(questionIds && questionIds.length > 0 ? { id: { in: questionIds } } : {}),
    },
    orderBy: { urutan: "asc" },
  });

  if (source.length === 0) {
    return Response.json({ error: "Tidak ada soal yang dipilih dari bank soal." }, { status: 400 });
  }

  const last = await prisma.question.aggregate({ where: { examId }, _max: { urutan: true } });
  const baseOrder = last._max.urutan || 0;

  await prisma.question.createMany({
    data: source.map((q, idx) => ({
      examId,
      urutan: baseOrder + idx + 1,
      tipe: q.tipe,
      teks: q.teks,
      opsi: q.opsi,
      kunci: q.kunci,
      bobot: q.bobot,
    })),
  });

  revalidateTag(`exam-questions-${examId}`);
  revalidateTag("exams-active");
  return Response.json({ ok: true, copied: source.length });
}
