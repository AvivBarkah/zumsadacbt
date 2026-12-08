import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const exams = await prisma.exam.findMany({
    orderBy: [{ tingkat: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { questions: true, submissions: true } } },
  });
  return Response.json({ exams });
}

const CreateExam = z.object({
  judul: z.string().trim().min(2, "Judul ujian minimal 2 karakter"),
  tingkat: z.enum(["X", "XI", "XII"]),
  durasiMenit: z.coerce.number().int().min(0).max(600).default(60),
  toleransiMenit: z.coerce.number().int().min(0).max(120).default(10),
  minMenit: z.coerce.number().int().min(0).max(600).default(30),
});

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = CreateExam.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data ujian tidak valid" },
      { status: 400 }
    );
  }
  const [settingAc, existing] = await Promise.all([
    prisma.globalSetting.findUnique({ where: { key: "anti_cheat" }, select: { value: true } }),
    prisma.exam.findFirst({ select: { antiCheat: true }, orderBy: { createdAt: "asc" } }),
  ]);
  let defaultAntiCheat: string[] | undefined;
  if (settingAc) {
    try {
      const arr = JSON.parse(settingAc.value);
      if (Array.isArray(arr)) defaultAntiCheat = arr;
    } catch {}
  } else if (existing) {
    defaultAntiCheat = existing.antiCheat.filter((x) => !x.startsWith("UA:"));
  }
  const exam = await prisma.exam.create({
    data: {
      ...parsed.data,
      acakSoal: true,
      acakOpsi: true,
      isActive: false,
      ...(defaultAntiCheat ? { antiCheat: defaultAntiCheat } : {}),
    },
    include: { _count: { select: { questions: true, submissions: true } } },
  });
  revalidateTag("exams-active");
  return Response.json({ exam }, { status: 201 });
}
