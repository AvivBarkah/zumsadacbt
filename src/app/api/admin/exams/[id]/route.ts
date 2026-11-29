import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const exam = await prisma.exam.findUnique({
    where: { id },
    include: { questions: { orderBy: { urutan: "asc" } } },
  });
  return exam ? Response.json({ exam }) : Response.json({ error: "Tidak ada" }, { status: 404 });
}

const Patch = z.object({
  judul: z.string().min(1).optional(),
  durasiMenit: z.coerce.number().int().min(1).max(600).optional(),
  toleransiMenit: z.coerce.number().int().min(0).max(120).optional(),
  minMenit: z.coerce.number().int().min(0).max(600).optional(),
  acakSoal: z.boolean().optional(),
  acakOpsi: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const p = Patch.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const exam = await prisma.exam.update({ where: { id }, data: p.data });
  return Response.json({ exam });
}
