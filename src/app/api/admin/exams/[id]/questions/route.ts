import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

const Q = z.object({
  id: z.string().optional(),
  tipe: z.enum(["PG", "ISIAN"]),
  teks: z.string().min(1),
  opsi: z.array(z.string()).max(5).default([]),
  kunci: z.string().nullable().optional(),
  bobot: z.coerce.number().min(0).max(1000),
});

// Simpan (buat/ubah) satu soal
export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: examId } = await params;
  const p = Q.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: "Data soal tidak valid" }, { status: 400 });
  const q = p.data;
  if (q.tipe === "PG") {
    const filled = q.opsi.filter((o) => o.trim()).length;
    if (filled < 2) return Response.json({ error: "Isi minimal 2 opsi" }, { status: 400 });
    if (!q.kunci || !"ABCDE".includes(q.kunci) || !q.opsi["ABCDE".indexOf(q.kunci)]?.trim())
      return Response.json({ error: "Pilih kunci jawaban yang valid" }, { status: 400 });
  }
  const data = {
    tipe: q.tipe,
    teks: q.teks,
    opsi: q.tipe === "PG" ? q.opsi : [],
    kunci: q.tipe === "PG" ? q.kunci : null,
    bobot: q.bobot,
  };
  if (q.id) {
    const existing = await prisma.question.findFirst({ where: { id: q.id, examId }, select: { id: true } });
    if (!existing) return Response.json({ error: "Soal tidak ditemukan pada ujian ini" }, { status: 404 });
    const r = await prisma.question.update({ where: { id: q.id }, data });
    revalidateTag(`exam-questions-${examId}`);
    revalidateTag("exams-active");
    return Response.json({ question: r });
  }
  const last = await prisma.question.aggregate({ where: { examId }, _max: { urutan: true } });
  const r = await prisma.question.create({
    data: { ...data, examId, urutan: (last._max.urutan || 0) + 1 },
  });
  revalidateTag(`exam-questions-${examId}`);
  revalidateTag("exams-active");
  return Response.json({ question: r });
}

// Atur bobot massal: { tipe, bobot }
export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: examId } = await params;
  const b = await req.json().catch(() => ({}));
  const bobot = Number(b.bobot);
  if (!["PG", "ISIAN"].includes(b.tipe) || !Number.isFinite(bobot) || bobot < 0)
    return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const r = await prisma.question.updateMany({ where: { examId, tipe: b.tipe }, data: { bobot } });
  revalidateTag(`exam-questions-${examId}`);
  return Response.json({ updated: r.count });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: examId } = await params;
  const qid = new URL(req.url).searchParams.get("qid");
  if (!qid) return Response.json({ error: "qid" }, { status: 400 });
  await prisma.question.deleteMany({ where: { id: qid, examId } });
  revalidateTag(`exam-questions-${examId}`);
  revalidateTag("exams-active");
  return Response.json({ ok: true });
}
