import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { importSiswaCsv } from "@/lib/importSiswa";
import { normalizeJurusan, normalizeNama } from "@/lib/util";

export const dynamic = "force-dynamic";

const StudentInput = z.object({
  nama: z.string().trim().min(2, "Nama siswa minimal 2 karakter"),
  ruangKelas: z.string().trim().min(1, "Ruang kelas wajib diisi"),
  noAbsen: z.coerce.number().int().min(1, "No. absen minimal 1").max(999),
  jurusan: z.string().trim().min(2, "Jurusan wajib diisi"),
  jenisKelamin: z.string().trim().optional().nullable(),
});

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
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    const parsed = StudentInput.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Data siswa tidak valid" },
        { status: 400 }
      );
    }
    try {
      const student = await prisma.student.create({
        data: {
          nama: normalizeNama(parsed.data.nama),
          ruangKelas: parsed.data.ruangKelas.toUpperCase(),
          noAbsen: parsed.data.noAbsen,
          jurusan: normalizeJurusan(parsed.data.jurusan),
          jenisKelamin: parsed.data.jenisKelamin || null,
          isManual: true,
        },
      });
      revalidateTag("siswa-list");
      revalidateTag("kelas-list");
      return Response.json({ student }, { status: 201 });
    } catch {
      return Response.json(
        { error: "Siswa dengan kelas, no. absen, dan nama tersebut sudah ada." },
        { status: 409 }
      );
    }
  }

  const text = await req.text();
  try {
    const result = await importSiswaCsv(text);
    revalidateTag("siswa-list");
    revalidateTag("kelas-list");
    return Response.json(result);
  } catch {
    return Response.json({ error: "File CSV tidak terbaca. Pastikan format kolom benar." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const PatchBody = StudentInput.extend({ id: z.string().min(1) });
  const parsed = PatchBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Data siswa tidak valid" },
      { status: 400 }
    );
  }
  try {
    const student = await prisma.student.update({
      where: { id: parsed.data.id },
      data: {
        nama: normalizeNama(parsed.data.nama),
        ruangKelas: parsed.data.ruangKelas.toUpperCase(),
        noAbsen: parsed.data.noAbsen,
        jurusan: normalizeJurusan(parsed.data.jurusan),
        jenisKelamin: parsed.data.jenisKelamin || null,
      },
    });
    revalidateTag("siswa-list");
    revalidateTag("kelas-list");
    return Response.json({ student });
  } catch {
    return Response.json({ error: "Gagal memperbarui data siswa (duplikat atau tidak ditemukan)." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id) return Response.json({ error: "ID siswa wajib diisi" }, { status: 400 });
  try {
    await prisma.student.delete({ where: { id } });
    revalidateTag("siswa-list");
    revalidateTag("kelas-list");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Siswa tidak ditemukan atau gagal dihapus." }, { status: 404 });
  }
}
