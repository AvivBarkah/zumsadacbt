import { Prisma } from "@prisma/client";

type Sub = Prisma.SubmissionGetPayload<{
  include: { answers: true; violations: true };
}>;
type Q = Prisma.QuestionGetPayload<object>;

export type Hasil = {
  pgPoin: number;
  isianPoin: number;
  maxPoin: number;
  maxPg: number;
  maxIsian: number;
  nilai: number;
  belumDikoreksi: number;
};

export function hitung(sub: Sub, questions: Q[]): Hasil {
  const ans = new Map(sub.answers.map((a) => [a.questionId, a]));
  let pg = 0,
    isian = 0,
    maxPg = 0,
    maxIsian = 0,
    belum = 0;
  for (const q of questions) {
    const a = ans.get(q.id);
    if (q.tipe === "PG") {
      maxPg += q.bobot;
      if (a && q.kunci && a.jawaban === q.kunci) pg += q.bobot;
    } else {
      maxIsian += q.bobot;
      if (a?.skor != null) isian += Math.min(a.skor, q.bobot);
      else if (a && a.jawaban.trim()) belum++;
    }
  }
  const max = maxPg + maxIsian;
  return {
    pgPoin: pg,
    isianPoin: isian,
    maxPoin: max,
    maxPg,
    maxIsian,
    nilai: max ? ((pg + isian) / max) * 100 : 0,
    belumDikoreksi: belum,
  };
}

export type Status = "NORMAL" | "PERIKSA" | "CURIGA";

export function statusPelanggaran(v: { tipe: string; durasi: number | null }[]): {
  status: Status;
  keluar: number;
  totalDetik: number;
} {
  const keluar = v.filter((x) => x.tipe === "KELUAR");
  const totalDetik = keluar.reduce((s, x) => s + (x.durasi || 0), 0);
  const ipBeda = v.some((x) => x.tipe === "IP_BERBEDA");
  let status: Status = "NORMAL";
  if (keluar.length >= 3 || totalDetik >= 120 || ipBeda) status = "CURIGA";
  else if (keluar.length >= 1 || v.length > 0) status = "PERIKSA";
  return { status, keluar: keluar.length, totalDetik };
}

export function deadline(exam: {
  durasiMenit: number;
  toleransiMenit: number;
}, mulai: Date) {
  if (exam.durasiMenit <= 0) {
    // Tanpa batas waktu: kembalikan tanggal jauh di masa depan agar tidak pernah kedaluwarsa.
    return new Date(8640000000000000);
  }
  return new Date(
    mulai.getTime() + (exam.durasiMenit + exam.toleransiMenit) * 60000
  );
}
