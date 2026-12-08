import { revalidateTag } from "next/cache";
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

const DEFAULT_ANTI_CHEAT = [
  "KELUAR",
  "SPLIT_SCREEN",
  "KELUAR_FULLSCREEN",
  "COPY_PASTE",
  "TOMBOL_BACK",
];
const DEFAULT_UA = "wv, exambro, riyo";

const Body = z.object({
  antiCheat: z.array(z.enum(ALL_ANTI_CHEAT)),
  exambroUa: z.string().trim().max(300).optional(),
});

function splitLegacyConfig(raw: string[]) {
  const uaEntry = raw.find((x) => x.startsWith("UA:"));
  const exambroUa = uaEntry ? uaEntry.slice(3).trim() || DEFAULT_UA : DEFAULT_UA;
  const antiCheat = raw.filter((x) => !x.startsWith("UA:"));
  return { antiCheat, exambroUa };
}

export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  const [settingAc, settingUa] = await Promise.all([
    prisma.globalSetting.findUnique({ where: { key: "anti_cheat" } }),
    prisma.globalSetting.findUnique({ where: { key: "exambro_ua" } }),
  ]);

  if (settingAc && settingUa) {
    let antiCheat = DEFAULT_ANTI_CHEAT;
    try {
      const parsed = JSON.parse(settingAc.value);
      if (Array.isArray(parsed)) antiCheat = parsed;
    } catch {}
    return Response.json({
      antiCheat,
      exambroUa: settingUa.value.trim() || DEFAULT_UA,
    });
  }

  const first = await prisma.exam.findFirst({
    select: { antiCheat: true },
    orderBy: { createdAt: "asc" },
  });
  const legacy = first
    ? splitLegacyConfig(first.antiCheat)
    : { antiCheat: DEFAULT_ANTI_CHEAT, exambroUa: DEFAULT_UA };

  return Response.json({
    antiCheat: settingAc ? JSON.parse(settingAc.value) : legacy.antiCheat,
    exambroUa: settingUa ? settingUa.value.trim() || DEFAULT_UA : legacy.exambroUa,
  });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "Data anti-cheat tidak valid" }, { status: 400 });
  }

  let ua = parsed.data.exambroUa;
  if (ua === undefined) {
    const existingUa = await prisma.globalSetting.findUnique({
      where: { key: "exambro_ua" },
      select: { value: true },
    });
    if (existingUa) {
      ua = existingUa.value;
    } else {
      const first = await prisma.exam.findFirst({
        select: { antiCheat: true },
        orderBy: { createdAt: "asc" },
      });
      ua = first ? splitLegacyConfig(first.antiCheat).exambroUa : DEFAULT_UA;
    }
  }
  const cleanUa = ua.trim() || DEFAULT_UA;

  await prisma.$transaction([
    prisma.globalSetting.upsert({
      where: { key: "anti_cheat" },
      create: { key: "anti_cheat", value: JSON.stringify(parsed.data.antiCheat) },
      update: { value: JSON.stringify(parsed.data.antiCheat) },
    }),
    prisma.globalSetting.upsert({
      where: { key: "exambro_ua" },
      create: { key: "exambro_ua", value: cleanUa },
      update: { value: cleanUa },
    }),
    prisma.exam.updateMany({
      data: { antiCheat: parsed.data.antiCheat },
    }),
  ]);

  revalidateTag("exams-active");
  return Response.json({ ok: true, antiCheat: parsed.data.antiCheat, exambroUa: cleanUa });
}
