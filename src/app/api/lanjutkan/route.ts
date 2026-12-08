import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { DEVICE_COOKIE, STUDENT_COOKIE, makeStudentToken } from "@/lib/auth";
import { deadline } from "@/lib/score";

export async function POST(req: Request) {
  const c = await cookies();
  const deviceId = c.get(DEVICE_COOKIE)?.value || req.headers.get("x-device-id")?.trim();
  if (!deviceId) {
    return Response.json(
      { error: "Perangkat belum terdaftar. Silakan login ulang." },
      { status: 401 }
    );
  }

  const sub = await prisma.submission.findFirst({
    where: {
      deviceId,
      exam: { isActive: true },
    },
    include: { exam: true },
    orderBy: { mulai: "desc" },
  });

  if (!sub) {
    return Response.json(
      { error: "Perangkat lama belum mengonfirmasi kode, atau sesi tidak ditemukan." },
      { status: 404 }
    );
  }

  const dl = deadline(sub.exam, sub.mulai);
  if (sub.selesai || Date.now() > dl.getTime()) {
    if (!sub.selesai) {
      await prisma.submission.update({
        where: { id: sub.id },
        data: { selesai: dl },
      });
    }
    return Response.json(
      { error: "Ujian ini sudah selesai.", selesai: true },
      { status: 409 }
    );
  }

  c.set(DEVICE_COOKIE, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  c.set(STUDENT_COOKIE, makeStudentToken(sub.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return Response.json({ ok: true, deviceId });
}
