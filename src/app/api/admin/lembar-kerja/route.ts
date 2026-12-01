import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { hitung, statusPelanggaran } from "@/lib/score";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url);
  const examId = u.searchParams.get("examId") || "";
  const kelasParam = u.searchParams.get("kelas") || "";
  const kelasFilter = kelasParam
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { questions: { orderBy: { urutan: "asc" } } },
  });
  if (!exam) return Response.json({ error: "Ujian tidak ada" }, { status: 404 });

  const subs = await prisma.submission.findMany({
    where: {
      examId,
      ...(kelasFilter.length === 1
        ? { student: { ruangKelas: kelasFilter[0] } }
        : kelasFilter.length > 1
        ? { student: { ruangKelas: { in: kelasFilter } } }
        : {}),
    },
    include: { student: true, answers: true, violations: true },
  });

  const sorted = subs.sort(
    (a, b) =>
      a.student.ruangKelas.localeCompare(b.student.ruangKelas, "id", { numeric: true }) ||
      a.student.noAbsen - b.student.noAbsen
  );

  const items = sorted.map((s) => {
    const ansMap = new Map(s.answers.map((a) => [a.questionId, a]));
    return {
      id: s.id,
      nomorPeserta: s.nomorPeserta,
      mulai: s.mulai,
      selesai: s.selesai,
      student: {
        nama: s.student.nama,
        ruangKelas: s.student.ruangKelas,
        noAbsen: s.student.noAbsen,
        jurusan: s.student.jurusan,
      },
      hasil: hitung(s, exam.questions),
      pelanggaran: statusPelanggaran(s.violations),
      answers: exam.questions.map((q) => ({
        questionId: q.id,
        jawaban: ansMap.get(q.id)?.jawaban ?? "",
        skor: ansMap.get(q.id)?.skor ?? null,
      })),
    };
  });

  return Response.json({
    exam: { id: exam.id, judul: exam.judul, tingkat: exam.tingkat },
    questions: exam.questions.map((q) => ({
      id: q.id,
      urutan: q.urutan,
      tipe: q.tipe,
      teks: q.teks,
      kunci: q.kunci,
      bobot: q.bobot,
    })),
    items,
  });
}
