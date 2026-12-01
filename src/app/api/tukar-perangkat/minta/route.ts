import crypto from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DEVICE_COOKIE, makeDeviceToken } from "@/lib/auth";
import { deadline } from "@/lib/score";

const Body = z.object({
  submissionId: z.string().min(1),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 400 });
  }

  const c = await cookies();
  let deviceId = c.get(DEVICE_COOKIE)?.value || req.headers.get("x-device-id")?.trim();
  if (!deviceId) deviceId = makeDeviceToken();

  const sub = await prisma.submission.findUnique({
    where: { id: parsed.data.submissionId },
    include: { exam: true },
  });

  if (!sub || !sub.exam.isActive) {
    return Response.json({ error: "Sesi ujian aktif tidak ditemukan." }, { status: 404 });
  }

  const dl = deadline(sub.exam, sub.mulai);
  if (sub.selesai || Date.now() > dl.getTime()) {
    return Response.json(
      { error: "Ujian sudah selesai, perangkat tidak dapat ditukar." },
      { status: 409 }
    );
  }

  if (!sub.deviceId || sub.deviceId === deviceId) {
    return Response.json(
      { error: "Identitas tidak sedang terkunci di perangkat lain." },
      { status: 409 }
    );
  }

  const deviceOwner = await prisma.submission.findFirst({
    where: { examId: sub.examId, deviceId },
  });
  if (deviceOwner && deviceOwner.studentId !== sub.studentId) {
    return Response.json(
      { error: "Perangkat ini sudah terkunci untuk peserta lain." },
      { status: 409 }
    );
  }

  if (sub.swapCount >= 1) {
    return Response.json(
      { error: "Batas tukar perangkat mandiri (1x) sudah habis. Hubungi admin untuk reset." },
      { status: 403 }
    );
  }

  const code = crypto.randomInt(1000, 10000).toString();
  const expiresAt = new Date(Date.now() + 3 * 60 * 1000);

  await prisma.submission.update({
    where: { id: sub.id },
    data: {
      swapCode: code,
      swapExpiresAt: expiresAt,
      swapRequesterDeviceId: deviceId,
    },
  });

  c.set(DEVICE_COOKIE, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  return Response.json({
    ok: true,
    deviceId,
    code,
    expiresAt: expiresAt.toISOString(),
  });
}
