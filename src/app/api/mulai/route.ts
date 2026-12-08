import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DEVICE_COOKIE, STUDENT_COOKIE, makeDeviceToken, makeStudentToken } from "@/lib/auth";
import { clientIp, normalizeJurusan, normalizeNama, randomSeed, tingkatOf } from "@/lib/util";
import { deadline } from "@/lib/score";

const Body = z.object({
  studentId: z.string().optional(),
  manual: z.object({
    nama: z.string().trim().min(3),
    ruangKelas: z.string().trim().min(1),
    jurusan: z.string().trim().min(2),
  }).optional(),
  examId: z.string().min(1).optional(),
  nomorPeserta: z.string().trim().max(40).optional(),
  acknowledged: z.boolean().refine((value) => value, "Konfirmasi identitas wajib dicentang"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return Response.json({ error: parsed.error.issues[0]?.message || "Data tidak valid" }, { status: 400 });

  const { studentId, manual, examId, nomorPeserta: rawNomor } = parsed.data;
  let student = null;

  if (studentId) {
    student = await prisma.student.findUnique({ where: { id: studentId } });
  } else if (manual) {
    const kelas = manual.ruangKelas.toUpperCase().replace(/\s+/g, "-");
    const nama = normalizeNama(manual.nama);

    student = await prisma.student.findFirst({
      where: { ruangKelas: kelas, nama: { equals: nama, mode: "insensitive" } },
    });

    if (!student) {
      student = await prisma.$transaction(async (tx) => {
        const max = await tx.student.aggregate({
          where: { ruangKelas: kelas },
          _max: { noAbsen: true },
        });
        return tx.student.create({
          data: {
            nama,
            ruangKelas: kelas,
            noAbsen: (max._max.noAbsen || 0) + 1,
            jurusan: normalizeJurusan(manual.jurusan),
            isManual: true,
          },
        });
      });
      revalidateTag("siswa-list");
      revalidateTag("kelas-list");
    }
  }

  if (!student)
    return Response.json({ error: "Siswa tidak ditemukan" }, { status: 404 });

  const tingkat = tingkatOf(student.ruangKelas);
  const nowDate = new Date();
  let exam = tingkat
    ? await prisma.exam.findFirst({
        where: {
          ...(examId ? { id: examId } : {}),
          tingkat,
          isActive: true,
          AND: [
            { OR: [{ mulaiAt: null }, { mulaiAt: { lte: nowDate } }] },
            { OR: [{ selesaiAt: null }, { selesaiAt: { gte: nowDate } }] },
          ],
        },
        orderBy: [{ mulaiAt: "asc" }, { createdAt: "asc" }],
      })
    : null;

  if (!exam && tingkat) {
    const upcoming = await prisma.exam.findFirst({
      where: { tingkat, isActive: true, mulaiAt: { gt: nowDate } },
      orderBy: { mulaiAt: "asc" },
    });
    if (upcoming?.mulaiAt) {
      return Response.json(
        { error: `Ujian belum dibuka. Jadwal mulai ${upcoming.mulaiAt.toLocaleString("id-ID")}.` },
        { status: 403 }
      );
    }
    const ended = await prisma.exam.findFirst({
      where: { tingkat, isActive: true, selesaiAt: { lt: nowDate } },
      orderBy: { selesaiAt: "desc" },
    });
    if (ended?.selesaiAt) {
      return Response.json(
        { error: `Jadwal ujian telah berakhir pada ${ended.selesaiAt.toLocaleString("id-ID")}.` },
        { status: 403 }
      );
    }
  }

  if (!exam)
    return Response.json({ error: "Belum ada ujian aktif untuk kelas Anda." }, { status: 403 });

  const now = Date.now();
  if (exam.mulaiAt && now < exam.mulaiAt.getTime()) {
    return Response.json({ error: `Ujian belum dibuka. Jadwal mulai ${exam.mulaiAt.toLocaleString("id-ID")}.` }, { status: 403 });
  }
  if (exam.selesaiAt && now > exam.selesaiAt.getTime()) {
    return Response.json({ error: `Jadwal ujian telah berakhir pada ${exam.selesaiAt.toLocaleString("id-ID")}.` }, { status: 403 });
  }

  if (exam.antiCheat.includes("WAJIB_EXAMBRO")) {
    const ua = (req.headers.get("user-agent") || "").toLowerCase();
    const settingUa = await prisma.globalSetting.findUnique({
      where: { key: "exambro_ua" },
      select: { value: true },
    });
    const rawUa =
      settingUa?.value ||
      exam.antiCheat.find((x) => x.startsWith("UA:"))?.slice(3) ||
      "wv, exambro, riyo";
    const patterns = rawUa
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (patterns.length > 0 && !patterns.some((p) => ua.includes(p))) {
      return Response.json(
        { error: "Ujian hanya dapat diakses melalui aplikasi Riyo Exambro (browser biasa tidak diizinkan)." },
        { status: 403 }
      );
    }
  }

  const nomorPeserta =
    rawNomor && rawNomor.length > 0
      ? rawNomor
      : `${student.ruangKelas}-${String(student.noAbsen).padStart(2, "0")}`;

  if (rawNomor && rawNomor.length > 0) {
    const nomorDipakai = await prisma.submission.findFirst({
      where: {
        examId: exam.id,
        nomorPeserta,
        NOT: { studentId: student.id },
      },
    });
    if (nomorDipakai) {
      return Response.json(
        { error: "Nomor peserta ini sudah digunakan oleh peserta lain pada ujian ini." },
        { status: 409 }
      );
    }
  }

  const c = await cookies();
  let deviceId = c.get(DEVICE_COOKIE)?.value || req.headers.get("x-device-id")?.trim();
  if (!deviceId) deviceId = makeDeviceToken();

  const deviceOwner = await prisma.submission.findFirst({
    where: { examId: exam.id, deviceId },
  });
  if (deviceOwner && deviceOwner.studentId !== student.id) {
    return Response.json({ error: "Perangkat ini sudah dikunci untuk identitas peserta lain." }, { status: 409 });
  }

  const ip = clientIp(req);
  let sub = await prisma.submission.findUnique({
    where: { examId_studentId: { examId: exam.id, studentId: student.id } },
  });

  if (sub) {
    const dl = deadline(exam, sub.mulai);
    if (sub.selesai || Date.now() > dl.getTime()) {
      if (!sub.selesai) {
        await prisma.submission.update({ where: { id: sub.id }, data: { selesai: dl } });
      }
      return Response.json(
        { error: "Anda sudah menyelesaikan ujian ini. Hubungi admin untuk reset jika diperlukan.", code: "ALREADY_FINISHED" },
        { status: 409 }
      );
    }

    if (sub.deviceId && sub.deviceId !== deviceId) {
      if (exam.antiCheat.includes("KUNCI_PERANGKAT")) {
        const answered = await prisma.answer.findMany({
          where: { submissionId: sub.id, jawaban: { not: "" } },
          select: { question: { select: { tipe: true } } },
        });
        const pgAnswered = answered.filter((a) => a.question.tipe === "PG").length;
        const isianAnswered = answered.length - pgAnswered;
        return Response.json(
          {
            error: "Identitas ini sedang aktif di perangkat lain.",
            code: "CONFLICT_DEVICE",
            conflict: {
              submissionId: sub.id,
              mulai: sub.mulai.toISOString(),
              swapCount: sub.swapCount,
              canSwap: sub.swapCount < 1,
              pgAnswered,
              isianAnswered,
            },
          },
          { status: 409 }
        );
      }

      if (rawNomor && rawNomor.length > 0 && sub.nomorPeserta !== nomorPeserta) {
        return Response.json(
          { error: "Nomor peserta tidak sesuai dengan nomor yang terdaftar pada identitas ini." },
          { status: 409 }
        );
      }

      const [updatedSub] = await prisma.$transaction([
        prisma.submission.update({
          where: { id: sub.id },
          data: { deviceId },
        }),
        prisma.violation.create({
          data: {
            submissionId: sub.id,
            tipe: "PINDAH_PERANGKAT",
            detail: "Masuk kembali setelah keluar aplikasi / sesi perangkat baru",
          },
        }),
      ]);
      sub = updatedSub;
    } else if (!sub.deviceId) {
      sub = await prisma.submission.update({ where: { id: sub.id }, data: { deviceId, nomorPeserta } });
    } else if (rawNomor && rawNomor.length > 0 && sub.nomorPeserta !== nomorPeserta) {
      return Response.json(
        { error: "Nomor peserta tidak sesuai dengan nomor yang terdaftar pada identitas ini." },
        { status: 409 }
      );
    }
    if (sub.ip && sub.ip !== ip && sub.ip !== "unknown") {
      await prisma.violation.create({
        data: { submissionId: sub.id, tipe: "IP_BERBEDA", detail: `Masuk kembali dari IP berbeda (${sub.ip} → ${ip})` },
      });
    }
  } else {
    sub = await prisma.submission.create({
      data: { examId: exam.id, studentId: student.id, nomorPeserta, seed: randomSeed(), ip, deviceId },
    });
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

  return Response.json({ ok: true, deviceId, resumed: sub.nomorPeserta !== nomorPeserta || undefined });
}
