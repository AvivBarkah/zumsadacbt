import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const Q = z.object({
  id: z.string().optional(),
  tipe: z.enum(["PG", "ISIAN"]),
  teks: z.string().trim().min(1, "Teks soal wajib diisi"),
  opsi: z.array(z.string()).default([]),
  kunci: z.string().nullable().optional(),
  bobot: z.coerce.number().positive().default(1),
  topik: z.string().trim().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: bankId } = await params;
  const parsed = Q.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data soal tidak valid" },
      { status: 400 }
    );
  }
  const q = parsed.data;
  if (q.tipe === "PG") {
    const filled = q.opsi.filter((o) => o.trim()).length;
    if (filled < 2) return Response.json({ error: "Isi minimal 2 opsi" }, { status: 400 });
    if (!q.kunci || !"ABCDE".includes(q.kunci) || !q.opsi["ABCDE".indexOf(q.kunci)]?.trim()) {
      return Response.json({ error: "Pilih kunci jawaban yang valid" }, { status: 400 });
    }
  }
  const data = {
    tipe: q.tipe,
    teks: q.teks,
    opsi: q.tipe === "PG" ? q.opsi : [],
    kunci: q.tipe === "PG" ? q.kunci : null,
    bobot: q.bobot,
    topik: q.topik || null,
  };
  if (q.id) {
    const existing = await prisma.bankQuestion.findFirst({
      where: { id: q.id, bankId },
      select: { id: true },
    });
    if (!existing) {
      return Response.json({ error: "Soal tidak ditemukan pada bank soal ini" }, { status: 404 });
    }
    const r = await prisma.bankQuestion.update({ where: { id: q.id }, data });
    return Response.json({ question: r });
  }
  const last = await prisma.bankQuestion.aggregate({ where: { bankId }, _max: { urutan: true } });
  const r = await prisma.bankQuestion.create({
    data: { ...data, bankId, urutan: (last._max.urutan || 0) + 1 },
  });
  return Response.json({ question: r });
}

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: bankId } = await params;
  const b = await req.json().catch(() => ({}));
  const bobot = Number(b.bobot);
  if (!["PG", "ISIAN"].includes(b.tipe) || !(bobot > 0)) {
    return Response.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const r = await prisma.bankQuestion.updateMany({
    where: { bankId, tipe: b.tipe },
    data: { bobot },
  });
  return Response.json({ ok: true, count: r.count });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: bankId } = await params;
  const qid = new URL(req.url).searchParams.get("qid") || "";
  if (!qid) return Response.json({ error: "qid wajib" }, { status: 400 });
  await prisma.bankQuestion.deleteMany({ where: { id: qid, bankId } });
  return Response.json({ ok: true });
}
