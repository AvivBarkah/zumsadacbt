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
  "WAJIB_EXAMBRO",
] as const;

const DEFAULT_UA = "wv, exambro, riyo";

const Body = z.object({
  antiCheat: z.array(z.enum(ALL_ANTI_CHEAT)),
  exambroUa: z.string().trim().max(300).optional(),
});

function splitConfig(raw: string[]) {
  const uaEntry = raw.find((x) => x.startsWith("UA:"));
  const exambroUa = uaEntry ? uaEntry.slice(3).trim() || DEFAULT_UA : DEFAULT_UA;
  const antiCheat = raw.filter((x) => !x.startsWith("UA:"));
  return { antiCheat, exambroUa };
}

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const first = await prisma.exam.findFirst({
    select: { antiCheat: true },
    orderBy: { createdAt: "asc" },
  });
  if (!first) {
    return Response.json({
      antiCheat: ["KELUAR", "SPLIT_SCREEN", "KELUAR_FULLSCREEN", "COPY_PASTE", "TOMBOL_BACK"],
      exambroUa: DEFAULT_UA,
    });
  }
  return Response.json(splitConfig(first.antiCheat));
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "Data anti-cheat tidak valid" }, { status: 400 });
  }
  let ua = parsed.data.exambroUa;
  if (ua === undefined) {
    const first = await prisma.exam.findFirst({
      select: { antiCheat: true },
      orderBy: { createdAt: "asc" },
    });
    ua = first ? splitConfig(first.antiCheat).exambroUa : DEFAULT_UA;
  }
  const cleanUa = ua.trim() || DEFAULT_UA;
  const stored = [...parsed.data.antiCheat, `UA:${cleanUa}`];
  await prisma.exam.updateMany({
    data: { antiCheat: stored },
  });
  return Response.json({ ok: true, antiCheat: parsed.data.antiCheat, exambroUa: cleanUa });
}
