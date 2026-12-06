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
    hasDeviceLock: Boolean(s.deviceId),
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

// Lepas kunci perangkat ("UNLOCK") atau buka ulang sesi tanpa hapus jawaban ("REOPEN")
export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const sub = await prisma.submission.findUnique({ where: { id }, select: { id: true } });
  if (!sub) return Response.json({ error: "Tidak ada" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const mode = body?.mode === "REOPEN" ? "REOPEN" : "UNLOCK";

  if (mode === "REOPEN") {
    await prisma.$transaction([
      prisma.submission.update({
        where: { id },
        data: {
          selesai: null,
          mulai: new Date(),
          deviceId: null,
          swapCode: null,
          swapExpiresAt: null,
          swapRequesterDeviceId: null,
        },
      }),
      prisma.violation.create({
        data: {
          submissionId: id,
          tipe: "RESET_PERANGKAT",
          detail: "Sesi dibuka ulang oleh admin (jawaban tetap aman)",
        },
      }),
    ]);
    return Response.json({ ok: true, mode: "REOPEN" });
  }

  await prisma.$transaction([
    prisma.submission.update({
      where: { id },
      data: {
        deviceId: null,
        swapCode: null,
        swapExpiresAt: null,
        swapRequesterDeviceId: null,
      },
    }),
    prisma.violation.create({
      data: {
        submissionId: id,
        tipe: "RESET_PERANGKAT",
        detail: "Kunci perangkat dilepas oleh admin (jawaban tetap aman)",
      },
    }),
  ]);

  return Response.json({ ok: true, mode: "UNLOCK" });
}

// Reset sesi siswa (misal salah masuk / ingin ujian ulang)
export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  await prisma.submission.delete({ where: { id } });
  return Response.json({ ok: true });
}
