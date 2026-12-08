import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function getSiswaByKelasCached(kelas: string) {
  return unstable_cache(
    async () =>
      prisma.student.findMany({
        where: { ruangKelas: kelas },
        orderBy: { noAbsen: "asc" },
        select: { id: true, nama: true, noAbsen: true, jurusan: true, jenisKelamin: true },
      }),
    ["siswa-by-kelas", kelas],
    { tags: ["siswa-list"], revalidate: 3600 }
  )();
}

export async function GET(req: Request) {
  const kelas = new URL(req.url).searchParams.get("kelas") || "";
  if (!kelas) return Response.json({ siswa: [] });
  const siswa = await getSiswaByKelasCached(kelas);
  return Response.json({ siswa });
}
