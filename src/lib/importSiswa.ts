import { parse } from "csv-parse/sync";
import { prisma } from "./db";
import { normalizeJurusan } from "./util";

/** Impor CSV siswa: no_absen,nama,jenis_kelamin,jurusan,ruang_kelas. Tidak menimpa data yang sudah ada. */
export async function importSiswaCsv(text: string) {
  const rows: Record<string, string>[] = parse(text.replace(/^\uFEFF/, ""), {
    columns: (h: string[]) => h.map((x) => x.trim().toLowerCase()),
    skip_empty_lines: true,
    trim: true,
  });
  const data = rows
    .map((r) => ({
      nama: (r.nama || "").replace(/\s+/g, " ").trim(),
      ruangKelas: (r.ruang_kelas || r.kelas || "").trim().toUpperCase(),
      noAbsen: parseInt(r.no_absen, 10),
      jenisKelamin: (r.jenis_kelamin || "").trim().toUpperCase() || null,
      jurusan: normalizeJurusan(r.jurusan || ""),
    }))
    .filter((r) => r.nama && r.ruangKelas && Number.isFinite(r.noAbsen));
  const res = await prisma.student.createMany({ data, skipDuplicates: true });
  return { dibaca: rows.length, valid: data.length, ditambah: res.count };
}
