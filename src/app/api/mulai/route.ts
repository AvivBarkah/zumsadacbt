import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { STUDENT_COOKIE } from "@/lib/auth";
import { clientIp, normalizeJurusan, randomSeed, tingkatOf } from "@/lib/util";

const Body = z.object({
  studentId: z.string().optional(),
  manual: z
    .object({
      nama: z.string().trim().min(3),
      ruangKelas: z.string().trim().min(1),
      noAbsen: z.coerce.number().int().min(1).max(99),
      jurusan: z.string().trim().min(2),
    })
    .optional(),
  nomorPeserta: z.string().trim().min(1, "Nomor peserta wajib diisi").max(40),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  const { studentId, manual, nomorPeserta } = parsed.data;

  let student = null;
  if (studentId) {
    student = await prisma.student.findUnique({ where: { id: studentId } });
  } else if (manual) {
    const kelas = manual.ruangKelas.toUpperCase().replace(/\s+/g, "-");
    const nama = manual.nama.replace(/\s+/g, " ");
    student =
      (await prisma.student.findFirst({
        where: { ruangKelas: kelas, nama: { equals: nama, mode: "insensitive" } },
      })) ||
      (await prisma.student.create({
        data: {
          nama,
          ruangKelas: kelas,
          noAbsen: manual.noAbsen,
          jurusan: normalizeJurusan(manual.jurusan),
          isManual: true,
        },
      }));
  }
  if (!student)
    return Response.json({ error: "Siswa tidak ditemukan" }, { status: 404 });

  const tingkat = tingkatOf(student.ruangKelas);
  const exam = tingkat
    ? await prisma.exam.findFirst({ where: { tingkat, isActive: true } })
    : null;
  if (!exam)
    return Response.json(
      { error: "Belum ada ujian aktif untuk kelas Anda." },
      { status: 403 }
    );

  const ip = clientIp(req);
  let sub = await prisma.submission.findUnique({
    where: { examId_studentId: { examId: exam.id, studentId: student.id } },
  });
  if (sub) {
    if (sub.ip && sub.ip !== ip && sub.ip !== "unknown") {
      await prisma.violation.create({
        data: {
          submissionId: sub.id,
          tipe: "IP_BERBEDA",
          detail: `Masuk kembali dari IP berbeda (${sub.ip} → ${ip})`,
        },
      });
    }
  } else {
    sub = await prisma.submission.create({
      data: {
        examId: exam.id,
        studentId: student.id,
        nomorPeserta,
        seed: randomSeed(),
        ip,
      },
    });
  }

  const c = await cookies();
  c.set(STUDENT_COOKIE, sub.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return Response.json({ ok: true, resumed: sub.nomorPeserta !== nomorPeserta || undefined });
}
