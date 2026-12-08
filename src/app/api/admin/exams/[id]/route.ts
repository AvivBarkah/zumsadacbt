import { revalidateTag } from "next/cache";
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
  judul: z.string().trim().min(2, "Judul ujian minimal 2 karakter").optional(),
  tingkat: z.enum(["X", "XI", "XII"]).optional(),
  durasiMenit: z.coerce.number().int().min(0).max(600).optional(),
  toleransiMenit: z.coerce.number().int().min(0).max(120).optional(),
  minMenit: z.coerce.number().int().min(0).max(600).optional(),
  acakSoal: z.boolean().optional(),
  acakOpsi: z.boolean().optional(),
  antiCheat: z
    .array(
      z.enum([
        "KELUAR",
        "SPLIT_SCREEN",
        "KELUAR_FULLSCREEN",
        "COPY_PASTE",
        "TOMBOL_BACK",
        "KUNCI_PERANGKAT",
        "WAJIB_EXAMBRO",
      ])
    )
    .optional(),
  isActive: z.boolean().optional(),
  mulaiAt: z.string().nullable().optional(),
  selesaiAt: z.string().nullable().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  const p = Patch.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });

  const data: Record<string, unknown> = { ...p.data };
  if (p.data.mulaiAt !== undefined)
    data.mulaiAt = p.data.mulaiAt ? new Date(p.data.mulaiAt) : null;
  if (p.data.selesaiAt !== undefined)
    data.selesaiAt = p.data.selesaiAt ? new Date(p.data.selesaiAt) : null;

  const existing = await prisma.exam.findUnique({
    where: { id },
    select: { mulaiAt: true, selesaiAt: true, durasiMenit: true, minMenit: true },
  });
  if (!existing) return Response.json({ error: "Ujian tidak ditemukan" }, { status: 404 });

  const effectiveDurasi =
    typeof p.data.durasiMenit === "number" ? p.data.durasiMenit : existing.durasiMenit;
  const effectiveMin =
    typeof p.data.minMenit === "number" ? p.data.minMenit : existing.minMenit;
  if (effectiveDurasi > 0 && effectiveMin > effectiveDurasi)
    return Response.json(
      { error: "Waktu minimal pengerjaan tidak boleh melebihi durasi ujian" },
      { status: 400 }
    );

  const effectiveStart = Object.prototype.hasOwnProperty.call(data, "mulaiAt")
    ? data.mulaiAt instanceof Date ? data.mulaiAt : null
    : existing.mulaiAt;
  const effectiveEnd = Object.prototype.hasOwnProperty.call(data, "selesaiAt")
    ? data.selesaiAt instanceof Date ? data.selesaiAt : null
    : existing.selesaiAt;
  if (effectiveStart && effectiveEnd && effectiveStart >= effectiveEnd)
    return Response.json({ error: "Waktu selesai harus setelah waktu mulai" }, { status: 400 });

  const exam = await prisma.exam.update({ where: { id }, data });
  revalidateTag(`exam-questions-${id}`);
  revalidateTag("exams-active");
  return Response.json({ exam });
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await params;
  try {
    await prisma.exam.delete({ where: { id } });
    revalidateTag(`exam-questions-${id}`);
    revalidateTag("exams-active");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Ujian tidak ditemukan" }, { status: 404 });
  }
}
