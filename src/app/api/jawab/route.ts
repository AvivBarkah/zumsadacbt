import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { loadSession } from "@/lib/session";
import { STUDENT_COOKIE } from "@/lib/auth";

async function saveAnswers(
  submissionId: string,
  examId: string,
  answers: Record<string, string>
) {
  const keys = Object.keys(answers);
  if (keys.length === 0) return;

  const valid = new Set(
    (
      await prisma.question.findMany({
        where: { examId },
        select: { id: true },
      })
    ).map((q) => q.id)
  );

  const entries = Object.entries(answers).filter(([qid]) => valid.has(qid));
  if (entries.length === 0) return;

  const ids = entries.map(() => crypto.randomUUID());
  const qids = entries.map(([qid]) => qid);
  const vals = entries.map(([, jawaban]) => String(jawaban).slice(0, 10000));

  // 1 query bulk upsert untuk meringankan beban koneksi database saat banyak siswa bersamaan
  await prisma.$executeRaw`
    INSERT INTO "Answer" ("id", "submissionId", "questionId", "jawaban", "updatedAt")
    SELECT u.id, ${submissionId}, u.qid, u.val, NOW()
    FROM UNNEST(${ids}::text[], ${qids}::text[], ${vals}::text[]) AS u(id, qid, val)
    ON CONFLICT ("submissionId", "questionId")
    DO UPDATE SET "jawaban" = EXCLUDED."jawaban", "updatedAt" = NOW()
  `;
}

// Simpan otomatis (autosave) atau kirim akhir.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const kirim = Boolean(body.kirim);

  const s = await loadSession({ graceMs: kirim ? 15000 : 0 });
  if (!s) return Response.json({ error: "Sesi tidak ada" }, { status: 401 });

  const { sub, exam, dl } = s;
  const answers: Record<string, string> =
    body.answers && typeof body.answers === "object" ? body.answers : {};

  if (sub.selesai) {
    if (kirim) {
      (await cookies()).set(STUDENT_COOKIE, "", { path: "/", maxAge: 0 });
    }
    return Response.json({ selesai: true });
  }

  await saveAnswers(sub.id, exam.id, answers);

  if (kirim) {
    const nowMs = Date.now();
    const elapsed = nowMs - sub.mulai.getTime();
    if (nowMs < dl.getTime() && elapsed < exam.minMenit * 60000) {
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
      data: { selesai: nowMs > dl.getTime() ? dl : new Date() },
    });
    (await cookies()).set(STUDENT_COOKIE, "", { path: "/", maxAge: 0 });
    return Response.json({ selesai: true });
  }

  return Response.json({ ok: true });
}
