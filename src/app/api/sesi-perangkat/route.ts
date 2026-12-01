import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { DEVICE_COOKIE } from "@/lib/auth";
import { deadline } from "@/lib/score";

export async function GET(req: Request) {
  const c = await cookies();
  const cookieDeviceId = c.get(DEVICE_COOKIE)?.value;
  const headerDeviceId = req.headers.get("x-device-id")?.trim();
  const deviceId = cookieDeviceId || headerDeviceId;
  if (!deviceId) {
    return Response.json({ status: "NONE" });
  }

  const sub = await prisma.submission.findFirst({
    where: {
      deviceId,
      exam: { isActive: true },
    },
    include: {
      student: true,
      exam: {
        include: {
          _count: { select: { questions: true } },
        },
      },
    },
    orderBy: { mulai: "desc" },
  });

  if (!sub) {
    return Response.json({ status: "NONE" });
  }

  let selesai = sub.selesai;
  const dl = deadline(sub.exam, sub.mulai);
  if (!selesai && Date.now() > dl.getTime()) {
    selesai = dl;
    await prisma.submission.update({
      where: { id: sub.id },
      data: { selesai: dl },
    });
  }

  let terjawab = 0;
  if (selesai) {
    terjawab = await prisma.answer.count({
      where: {
        submissionId: sub.id,
        jawaban: { not: "" },
      },
    });
  }

  if (!cookieDeviceId && headerDeviceId) {
    c.set(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: !!process.env.VERCEL,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return Response.json({
    status: selesai ? "FINISHED" : "ACTIVE",
    deviceId,
    submissionId: sub.id,
    examJudul: sub.exam.judul,
    nama: sub.student.nama,
    ruangKelas: sub.student.ruangKelas,
    jurusan: sub.student.jurusan,
    nomorPeserta: sub.nomorPeserta,
    mulai: sub.mulai.toISOString(),
    selesai: selesai ? selesai.toISOString() : null,
    swapCount: sub.swapCount,
    canSwap: !selesai && sub.swapCount < 1,
    terjawab,
    total: sub.exam._count.questions,
  });
}
