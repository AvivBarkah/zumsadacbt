import { cookies } from "next/headers";
import { prisma } from "./db";
import { STUDENT_COOKIE, DEVICE_COOKIE } from "./auth";
import { deadline } from "./score";

export async function loadSession(opts?: { graceMs?: number }) {
  const c = await cookies();
  const sid = c.get(STUDENT_COOKIE)?.value;
  if (!sid) return null;
  const sub = await prisma.submission.findUnique({
    where: { id: sid },
    include: { exam: true, student: true },
  });
  if (!sub) return null;
  const deviceId = c.get(DEVICE_COOKIE)?.value;
  if (sub.deviceId && sub.deviceId !== deviceId) return null;
  let selesai = sub.selesai;
  const dl = deadline(sub.exam, sub.mulai);
  const graceMs = opts?.graceMs ?? 0;
  if (!selesai && Date.now() > dl.getTime() + graceMs) {
    selesai = dl;
    await prisma.submission.update({
      where: { id: sub.id },
      data: { selesai: dl },
    });
  }
  return { sub: { ...sub, selesai }, exam: sub.exam, student: sub.student, dl };
}
