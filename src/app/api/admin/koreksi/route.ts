import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Daftar jawaban isian per soal (untuk koreksi cepat)
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url);
  const questionId = u.searchParams.get("questionId") || "";
  const kelas = u.searchParams.get("kelas") || "";
  const q = await prisma.question.findUnique({ where: { id: questionId } });
  if (!q) return Response.json({ error: "Soal tidak ada" }, { status: 404 });
  const subs = await prisma.submission.findMany({
    where: { examId: q.examId, ...(kelas ? { student: { ruangKelas: kelas } } : {}) },
    include: { student: true, answers: { where: { questionId } } },
  });
  const items = subs
    .map((s) => ({
      submissionId: s.id,
      nama: s.student.nama,
      kelas: s.student.ruangKelas,
      noAbsen: s.student.noAbsen,
      jawaban: s.answers[0]?.jawaban ?? "",
      skor: s.answers[0]?.skor ?? null,
    }))
    .sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }) || a.noAbsen - b.noAbsen);
  return Response.json({ soal: { id: q.id, teks: q.teks, bobot: q.bobot }, items });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = await req.json().catch(() => ({}));
  const q = await prisma.question.findUnique({ where: { id: String(b.questionId) } });
  if (!q) return Response.json({ error: "Soal tidak ada" }, { status: 404 });
  const skor = b.skor === null || b.skor === "" ? null : Number(b.skor);
  if (skor !== null && (!Number.isFinite(skor) || skor < 0 || skor > q.bobot))
    return Response.json({ error: `Skor harus 0 – ${q.bobot}` }, { status: 400 });
  await prisma.answer.upsert({
    where: { submissionId_questionId: { submissionId: b.submissionId, questionId: q.id } },
    create: { submissionId: b.submissionId, questionId: q.id, jawaban: "", skor },
    update: { skor },
  });
  return Response.json({ ok: true });
}
