import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { importSiswaCsv } from "@/lib/importSiswa";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const kelas = new URL(req.url).searchParams.get("kelas");
  const siswa = await prisma.student.findMany({
    where: kelas ? { ruangKelas: kelas } : undefined,
    orderBy: [{ ruangKelas: "asc" }, { noAbsen: "asc" }],
  });
  const kelasList = (await prisma.student.groupBy({ by: ["ruangKelas"] }))
    .map((k) => k.ruangKelas)
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  return Response.json({ siswa, kelas: kelasList });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const text = await req.text();
  try {
    return Response.json(await importSiswaCsv(text));
  } catch {
    return Response.json({ error: "File CSV tidak terbaca. Pastikan format kolom benar." }, { status: 400 });
  }
}
