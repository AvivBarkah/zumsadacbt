import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const kelas = new URL(req.url).searchParams.get("kelas") || "";
  const siswa = await prisma.student.findMany({
    where: { ruangKelas: kelas },
    orderBy: { noAbsen: "asc" },
    select: { id: true, nama: true, noAbsen: true, jurusan: true, jenisKelamin: true },
  });
  return Response.json({ siswa });
}
