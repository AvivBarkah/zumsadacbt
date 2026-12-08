import { cookies } from "next/headers";
import { prisma } from "./db";
import { STUDENT_COOKIE, DEVICE_COOKIE, getStudentIdFromToken } from "./auth";
import { deadline } from "./score";

async function closeIfExpired(sub: { id: string; selesai: Date | null; mulai: Date; exam: { durasiMenit: number; toleransiMenit: number } }, graceMs: number) {
  let selesai = sub.selesai;
  const dl = deadline(sub.exam, sub.mulai);
  if (!selesai && Date.now() > dl.getTime() + graceMs) {
    selesai = dl;
    await prisma.submission.update({
      where: { id: sub.id },
      data: { selesai: dl },
    });
  }
  return { selesai, dl };
}

export async function loadSession(opts?: { graceMs?: number }) {
  const c = await cookies();
  const sid = getStudentIdFromToken(c.get(STUDENT_COOKIE)?.value);
  if (!sid) return null;
  const sub = await prisma.submission.findUnique({
    where: { id: sid },
    include: { exam: true, student: true },
  });
  if (!sub) return null;
  const deviceId = c.get(DEVICE_COOKIE)?.value;
  if (sub.deviceId && sub.deviceId !== deviceId) return null;
  const { selesai, dl } = await closeIfExpired(sub, opts?.graceMs ?? 0);
  return { sub: { ...sub, selesai }, exam: sub.exam, student: sub.student, dl };
}

/** Versi ringan tanpa memuat data Student untuk endpoint cepat (/api/jawab & /api/pelanggaran). */
export async function loadSessionLight(opts?: { graceMs?: number }) {
  const c = await cookies();
  const sid = getStudentIdFromToken(c.get(STUDENT_COOKIE)?.value);
  if (!sid) return null;
  const sub = await prisma.submission.findUnique({
    where: { id: sid },
    include: { exam: true },
  });
  if (!sub) return null;
  const deviceId = c.get(DEVICE_COOKIE)?.value;
  if (sub.deviceId && sub.deviceId !== deviceId) return null;
  const { selesai, dl } = await closeIfExpired(sub, opts?.graceMs ?? 0);
  return { sub: { ...sub, selesai }, exam: sub.exam, dl };
}
