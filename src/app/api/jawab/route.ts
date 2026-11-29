import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { loadSession } from "@/lib/session";
import { STUDENT_COOKIE } from "@/lib/auth";

async function saveAnswers(
  submissionId: string,
  examId: string,
  answers: Record<string, string>
) {
  const valid = new Set(
    (
      await prisma.question.findMany({
        where: { examId },
        select: { id: true },
      })
    ).map((q) => q.id)
  );
  const ops = Object.entries(answers)
    .filter(([qid]) => valid.has(qid))
    .map(([questionId, jawaban]) =>
      prisma.answer.upsert({
        where: { submissionId_questionId: { submissionId, questionId } },
        create: { submissionId, questionId, jawaban: String(jawaban).slice(0, 10000) },
        update: { jawaban: String(jawaban).slice(0, 10000) },
      })
    );
  await prisma.$transaction(ops);
}

// Simpan otomatis (autosave) atau kirim akhir.
export async function POST(req: Request) {
  const s = await loadSession();
  if (!s) return Response.json({ error: "Sesi tidak ada" }, { status: 401 });
  const { sub, exam } = s;
  const body = await req.json().catch(() => ({}));
  const answers: Record<string, string> = body.answers || {};

  if (sub.selesai) return Response.json({ selesai: true });

  await saveAnswers(sub.id, exam.id, answers);

  if (body.kirim) {
    const elapsed = Date.now() - sub.mulai.getTime();
    if (elapsed < exam.minMenit * 60000) {
      return Response.json(
        {
          error: `Ujian baru bisa dikirim setelah ${exam.minMenit} menit pengerjaan.`,
          sisaMs: exam.minMenit * 60000 - elapsed,
        },
        { status: 403 }
      );
    }
    await prisma.submission.update({
      where: { id: sub.id },
      data: { selesai: new Date() },
    });
    (await cookies()).set(STUDENT_COOKIE, "", { path: "/", maxAge: 0 });
    return Response.json({ selesai: true });
  }
  return Response.json({ ok: true });
}
