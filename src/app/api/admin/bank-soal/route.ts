import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const banks = await prisma.questionBank.findMany({
    orderBy: [{ tingkat: "asc" }, { mapel: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { questions: true } } },
  });
  return Response.json({ banks });
}

const CreateBank = z.object({
  judul: z.string().trim().min(2, "Judul bank soal minimal 2 karakter"),
  kategori: z.enum(["MAPEL", "OLIMPIADE", "TRYOUT", "TES"]).default("MAPEL"),
  mapel: z.string().trim().min(2, "Nama mapel minimal 2 karakter"),
  tingkat: z.enum(["X", "XI", "XII"]),
  deskripsi: z.string().trim().optional().nullable(),
});

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = CreateBank.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data bank soal tidak valid" },
      { status: 400 }
    );
  }
  const bank = await prisma.questionBank.create({
    data: {
      judul: parsed.data.judul,
      kategori: parsed.data.kategori,
      mapel: parsed.data.mapel,
      tingkat: parsed.data.tingkat,
      deskripsi: parsed.data.deskripsi || null,
    },
    include: { _count: { select: { questions: true } } },
  });
  return Response.json({ bank }, { status: 201 });
}
