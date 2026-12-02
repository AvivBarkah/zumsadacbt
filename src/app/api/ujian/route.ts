import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { loadSession } from "@/lib/session";
import { LETTERS, shuffleSeeded } from "@/lib/util";

export const dynamic = "force-dynamic";

function getExamQuestionsCached(examId: string) {
  return unstable_cache(
    async () =>
      prisma.question.findMany({
        where: { examId },
        orderBy: { urutan: "asc" },
        select: { id: true, tipe: true, teks: true, opsi: true },
      }),
    ["exam-questions", examId],
    { tags: [`exam-questions-${examId}`], revalidate: 3600 }
  )();
}

// Soal untuk siswa. TIDAK pernah menyertakan kunci jawaban.
export async function GET() {
  const s = await loadSession();
  if (!s) return Response.json({ error: "Sesi tidak ada" }, { status: 401 });
  const { sub, exam, student } = s;

  const base = {
    nama: student.nama,
    kelas: student.ruangKelas,
    judul: exam.judul,
    selesai: !!sub.selesai,
  };
  if (sub.selesai) return Response.json(base);

  const [qs, ans] = await Promise.all([
    getExamQuestionsCached(exam.id),
    prisma.answer.findMany({ where: { submissionId: sub.id } }),
  ]);

  const pg = qs.filter((q) => q.tipe === "PG");
  const isian = qs.filter((q) => q.tipe !== "PG");
  const ordered = exam.acakSoal
    ? [...shuffleSeeded(pg, sub.seed), ...shuffleSeeded(isian, sub.seed + 1)]
    : [...pg, ...isian];

  const questions = ordered.map((q, i) => {
    let opsi = q.opsi
      .map((teks, idx) => ({ key: LETTERS[idx], teks }))
      .filter((o) => o.teks.trim());
    if (q.tipe === "PG" && exam.acakOpsi)
      opsi = shuffleSeeded(opsi, sub.seed + i * 7 + 13);
    return {
      id: q.id,
      no: i + 1,
      tipe: q.tipe,
      teks: q.teks,
      opsi: q.tipe === "PG" ? opsi : [],
    };
  });

  return Response.json({
    ...base,
    serverNow: Date.now(),
    mulai: sub.mulai.getTime(),
    durasiMs: exam.durasiMenit * 60000,
    toleransiMs: exam.toleransiMenit * 60000,
    minMs: exam.minMenit * 60000,
    antiCheat: exam.antiCheat,
    questions,
    answers: Object.fromEntries(ans.map((a) => [a.questionId, a.jawaban])),
  });
}
