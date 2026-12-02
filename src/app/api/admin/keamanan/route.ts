import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ANTI_CHEAT = [
  "KELUAR",
  "SPLIT_SCREEN",
  "KELUAR_FULLSCREEN",
  "COPY_PASTE",
  "TOMBOL_BACK",
  "KUNCI_PERANGKAT",
] as const;

const Body = z.object({
  antiCheat: z.array(z.enum(ALL_ANTI_CHEAT)),
});

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const first = await prisma.exam.findFirst({
    select: { antiCheat: true },
    orderBy: { createdAt: "asc" },
  });
  return Response.json({
    antiCheat: first ? first.antiCheat : [...ALL_ANTI_CHEAT],
  });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "Data anti-cheat tidak valid" }, { status: 400 });
  }
  await prisma.exam.updateMany({
    data: { antiCheat: parsed.data.antiCheat },
  });
  return Response.json({ ok: true, antiCheat: parsed.data.antiCheat });
}
