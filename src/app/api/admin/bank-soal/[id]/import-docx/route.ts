import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { parseSoalDocx } from "@/lib/importSoalDocx";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { id: bankId } = await params;
  const preview = new URL(req.url).searchParams.get("preview") === "1";

  const bank = await prisma.questionBank.findUnique({ where: { id: bankId }, select: { id: true } });
  if (!bank) return Response.json({ error: "Bank soal tidak ditemukan" }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || !(file instanceof File)) {
    return Response.json({ error: "File Word (.docx) wajib diunggah." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".docx")) {
    return Response.json({ error: "Format file harus .docx (Microsoft Word)." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await parseSoalDocx(buffer).catch(() => null);
  if (!result) {
    return Response.json({ error: "Gagal membaca file .docx. Pastikan file tidak rusak atau terenkripsi." }, { status: 400 });
  }

  if (preview || result.questions.length === 0) {
    return Response.json({
      preview: true,
      count: result.questions.length,
      questions: result.questions,
      warnings: result.warnings,
    });
  }

  const last = await prisma.bankQuestion.aggregate({ where: { bankId }, _max: { urutan: true } });
  const baseOrder = last._max.urutan || 0;

  await prisma.bankQuestion.createMany({
    data: result.questions.map((q, idx) => ({
      bankId,
      urutan: baseOrder + idx + 1,
      tipe: q.tipe,
      teks: q.teks,
      opsi: q.opsi,
      kunci: q.kunci,
      bobot: q.bobot,
      topik: q.topik,
    })),
  });

  return Response.json({
    ok: true,
    imported: result.questions.length,
    warnings: result.warnings,
  });
}
