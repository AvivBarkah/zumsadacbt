import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const bank = await prisma.questionBank.findUnique({
    where: { id },
    include: { questions: { orderBy: { urutan: "asc" } } },
  });
  if (!bank) return Response.json({ error: "Bank soal tidak ditemukan" }, { status: 404 });
  return Response.json({ bank });
}

const PatchBank = z.object({
  judul: z.string().trim().min(2).optional(),
  kategori: z.enum(["MAPEL", "OLIMPIADE", "TRYOUT", "TES"]).optional(),
  mapel: z.string().trim().min(2).optional(),
  tingkat: z.enum(["X", "XI", "XII"]).optional(),
  deskripsi: z.string().trim().nullable().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const parsed = PatchBank.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }
  try {
    const bank = await prisma.questionBank.update({
      where: { id },
      data: parsed.data,
    });
    return Response.json({ bank });
  } catch {
    return Response.json({ error: "Bank soal tidak ditemukan" }, { status: 404 });
  }
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  try {
    await prisma.questionBank.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Bank soal tidak ditemukan" }, { status: 404 });
  }
}
