import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DEVICE_COOKIE, STUDENT_COOKIE } from "@/lib/auth";
import { deadline } from "@/lib/score";

const Body = z.object({
  code: z.string().trim().regex(/^\d{4}$/, "Kode harus 4 digit angka"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Kode tidak valid" },
      { status: 400 }
    );
  }

  const c = await cookies();
  const deviceId = c.get(DEVICE_COOKIE)?.value || req.headers.get("x-device-id")?.trim();
  if (!deviceId) {
    return Response.json({ error: "Sesi perangkat tidak ditemukan." }, { status: 401 });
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
    return Response.json({ error: "Tidak ada sesi aktif di perangkat ini." }, { status: 404 });
  }

  const dl = deadline(sub.exam, sub.mulai);
  if (sub.selesai || Date.now() > dl.getTime()) {
    return Response.json(
      { error: "Ujian sudah selesai, perangkat tidak dapat dilepas." },
      { status: 409 }
    );
  }

  if (sub.swapCount >= 1) {
    return Response.json(
      { error: "Batas tukar perangkat mandiri (1x) sudah habis. Hubungi admin." },
      { status: 403 }
    );
  }

  if (!sub.swapCode || !sub.swapExpiresAt || !sub.swapRequesterDeviceId) {
    return Response.json(
      { error: "Belum ada permintaan tukar perangkat. Minta pemilik asli membuat kode terlebih dahulu." },
      { status: 400 }
    );
  }

  if (sub.swapExpiresAt.getTime() < Date.now()) {
    return Response.json(
      { error: "Kode sudah kedaluwarsa. Minta pemilik asli membuat kode baru." },
      { status: 410 }
    );
  }

  if (sub.swapCode !== parsed.data.code) {
    return Response.json({ error: "Kode 4 digit tidak cocok." }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.submission.update({
      where: { id: sub.id },
      data: {
        deviceId: sub.swapRequesterDeviceId,
        swapCode: null,
        swapExpiresAt: null,
        swapRequesterDeviceId: null,
        swapCount: { increment: 1 },
      },
    }),
    prisma.violation.create({
      data: {
        submissionId: sub.id,
        tipe: "PINDAH_PERANGKAT",
        detail: "Tukar perangkat mandiri menggunakan kode persetujuan 4 digit",
      },
    }),
  ]);

  c.set(STUDENT_COOKIE, "", { path: "/", maxAge: 0 });

  return Response.json({ ok: true });
}
