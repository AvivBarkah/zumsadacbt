import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { hitung, statusPelanggaran } from "@/lib/score";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const s = await prisma.submission.findUnique({
    where: { id },
    include: {
      student: true,
      exam: { include: { questions: { orderBy: { urutan: "asc" } } } },
      answers: true,
      violations: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!s) return Response.json({ error: "Tidak ada" }, { status: 404 });
  const ans = new Map(s.answers.map((a) => [a.questionId, a]));
  return Response.json({
    student: s.student,
    nomorPeserta: s.nomorPeserta,
    mulai: s.mulai,
    selesai: s.selesai,
    ip: s.ip,
    hasil: hitung(s, s.exam.questions),
    pelanggaran: statusPelanggaran(s.violations),
    violations: s.violations,
    soal: s.exam.questions.map((q) => ({
      id: q.id, urutan: q.urutan, tipe: q.tipe, teks: q.teks, opsi: q.opsi,
      kunci: q.kunci, bobot: q.bobot,
      jawaban: ans.get(q.id)?.jawaban ?? "",
      skor: ans.get(q.id)?.skor ?? null,
    })),
  });
}

// Reset sesi siswa (misal salah masuk / ingin ujian ulang)
export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  await prisma.submission.delete({ where: { id } });
  return Response.json({ ok: true });
}
