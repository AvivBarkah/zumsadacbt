import { readFileSync } from "node:fs";
import { prisma } from "../src/lib/db";
import { importSiswaCsv } from "../src/lib/importSiswa";

async function main() {
  const csv = readFileSync("siswa.csv", "utf8");
  console.log("Siswa:", await importSiswaCsv(csv));

  for (const tingkat of ["XI", "XII"]) {
    const judul = `Fiqih/Qurdits Kelas ${tingkat}`;
    const ada = await prisma.exam.findFirst({ where: { tingkat } });
    if (!ada)
      await prisma.exam.create({
        data: { judul, tingkat, durasiMenit: 60, toleransiMenit: 10, minMenit: 30 },
      });
  }
  console.log("Ujian:", await prisma.exam.count(), "| Siswa di DB:", await prisma.student.count());
}
main().finally(() => prisma.$disconnect());
