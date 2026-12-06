import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { deadline, hitung, statusPelanggaran } from "@/lib/score";

export const dynamic = "force-dynamic";

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url);
  const examId = u.searchParams.get("examId") || "";
  const kelas = u.searchParams.get("kelas") || "";
  const isMonitor = u.searchParams.get("mode") === "monitor" && u.searchParams.get("format") !== "csv";
  if (isMonitor) {
    const subWhere = { examId, ...(kelas ? { student: { ruangKelas: kelas } } : {}) };
    const [exam, subs, violGroups] = await Promise.all([
      prisma.exam.findUnique({
        where: { id: examId },
        select: { id: true, judul: true, tingkat: true, durasiMenit: true, toleransiMenit: true },
      }),
      prisma.submission.findMany({
        where: subWhere,
        select: {
          id: true,
          studentId: true,
          nomorPeserta: true,
          mulai: true,
          selesai: true,
          student: {
            select: { nama: true, ruangKelas: true, noAbsen: true, jurusan: true, isManual: true },
          },
        },
      }),
      prisma.violation.groupBy({
        by: ["submissionId", "tipe"],
        where: { submission: subWhere },
        _count: { _all: true },
        _sum: { durasi: true },
      }),
    ]);
    if (!exam) return Response.json({ error: "Ujian tidak ada" }, { status: 404 });

    const violMap = new Map<
      string,
      { keluar: number; totalDetik: number; ipBeda: boolean; total: number }
    >();
    for (const g of violGroups) {
      const cur = violMap.get(g.submissionId) || {
        keluar: 0,
        totalDetik: 0,
        ipBeda: false,
        total: 0,
      };
      const cnt = g._count._all;
      cur.total += cnt;
      if (g.tipe === "KELUAR") {
        cur.keluar += cnt;
        cur.totalDetik += g._sum.durasi || 0;
      }
      if (g.tipe === "IP_BERBEDA" && cnt > 0) cur.ipBeda = true;
      violMap.set(g.submissionId, cur);
    }

    const nowMs = Date.now();
    const rows = subs
      .map((s) => {
        const vm = violMap.get(s.id);
        const keluar = vm?.keluar || 0;
        const totalDetik = vm?.totalDetik || 0;
        const status: "NORMAL" | "PERIKSA" | "CURIGA" =
          keluar >= 3 || totalDetik >= 120 || vm?.ipBeda
            ? "CURIGA"
            : keluar >= 1 || (vm?.total || 0) > 0
              ? "PERIKSA"
              : "NORMAL";
        const dl = deadline(exam, s.mulai);
        const selesai = s.selesai || (nowMs > dl.getTime() ? dl : null);
        const batas = s.mulai.getTime() + exam.durasiMenit * 60000;
        return {
          id: s.id,
          nomorPeserta: s.nomorPeserta,
          nama: s.student.nama,
          kelas: s.student.ruangKelas,
          noAbsen: s.student.noAbsen,
          jurusan: s.student.jurusan,
          isManual: s.student.isManual,
          mulai: s.mulai,
          selesai,
          sedangMengerjakan: !selesai,
          terlambat: exam.durasiMenit > 0 && !!selesai && selesai.getTime() > batas + 5000,
          durasiMenit: selesai ? Math.round((selesai.getTime() - s.mulai.getTime()) / 60000) : null,
          status,
          keluar,
          totalDetik,
        };
      })
      .sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }) || a.noAbsen - b.noAbsen);

    const sudah = new Set(subs.map((s) => s.studentId));
    const peserta = await prisma.student.findMany({
      where: { ruangKelas: { startsWith: exam.tingkat + "-" }, ...(kelas ? { ruangKelas: kelas } : {}) },
      select: { id: true, nama: true, ruangKelas: true, noAbsen: true },
      orderBy: [{ ruangKelas: "asc" }, { noAbsen: "asc" }],
    });
    const belum = peserta
      .filter((s) => !sudah.has(s.id))
      .map((s) => ({ id: s.id, nama: s.nama, kelas: s.ruangKelas, noAbsen: s.noAbsen }));

    return Response.json({
      exam: { id: exam.id, judul: exam.judul, tingkat: exam.tingkat },
      rows,
      belum,
    });
  }

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { questions: true },
  });
  if (!exam) return Response.json({ error: "Ujian tidak ada" }, { status: 404 });

  const subs = await prisma.submission.findMany({
    where: { examId, ...(kelas ? { student: { ruangKelas: kelas } } : {}) },
    include: { student: true, answers: true, violations: true },
  });

  const rows = subs
    .map((s) => {
      const h = hitung(s, exam.questions);
      const v = statusPelanggaran(s.violations);
      const dl = deadline(exam, s.mulai);
      const selesai = s.selesai || (Date.now() > dl.getTime() ? dl : null);
      const batas = s.mulai.getTime() + exam.durasiMenit * 60000;
      return {
        id: s.id,
        nomorPeserta: s.nomorPeserta,
        nama: s.student.nama,
        kelas: s.student.ruangKelas,
        noAbsen: s.student.noAbsen,
        jurusan: s.student.jurusan,
        isManual: s.student.isManual,
        mulai: s.mulai,
        selesai,
        sedangMengerjakan: !selesai,
        terlambat: exam.durasiMenit > 0 && !!selesai && selesai.getTime() > batas + 5000,
        durasiMenit: selesai ? Math.round((selesai.getTime() - s.mulai.getTime()) / 60000) : null,
        ...h,
        ...v,
      };
    })
    .sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }) || a.noAbsen - b.noAbsen);

  if (u.searchParams.get("format") === "csv") {
    const head = ["Kelas","No Absen","Nama","Jurusan","Nomor Peserta","Poin PG","Poin Isian","Poin Maks","Nilai","Durasi (menit)","Terlambat","Keluar Halaman (x)","Total Keluar (detik)","Status Pelanggaran","Data Manual"];
    const lines = rows.map((r) => [
      r.kelas, r.noAbsen, r.nama, r.jurusan, r.nomorPeserta, r.pgPoin, r.isianPoin, r.maxPoin,
      r.nilai.toFixed(2), r.durasiMenit ?? "", r.terlambat ? "Ya" : "", r.keluar, r.totalDetik,
      r.status, r.isManual ? "Ya" : "",
    ].map(csvCell).join(","));
    const body = "\uFEFF" + [head.map(csvCell).join(","), ...lines].join("\r\n");
    return new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rekap-${exam.tingkat}${kelas ? "-" + kelas : ""}.csv"`,
      },
    });
  }

  const sudah = new Set(subs.map((s) => s.studentId));
  const peserta = await prisma.student.findMany({
    where: { ruangKelas: { startsWith: exam.tingkat + "-" }, ...(kelas ? { ruangKelas: kelas } : {}) },
    orderBy: [{ ruangKelas: "asc" }, { noAbsen: "asc" }],
  });
  const belum = peserta
    .filter((s) => !sudah.has(s.id))
    .map((s) => ({ id: s.id, nama: s.nama, kelas: s.ruangKelas, noAbsen: s.noAbsen }));

  return Response.json({
    exam: { id: exam.id, judul: exam.judul, tingkat: exam.tingkat, maxPoin: exam.questions.reduce((a, q) => a + q.bobot, 0) },
    rows,
    belum,
  });
}

// Reset semua sesi/jawaban peserta pada satu ujian (opsional filter per kelas)
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url);
  const examId = u.searchParams.get("examId") || "";
  const kelas = u.searchParams.get("kelas") || "";
  if (!examId) return Response.json({ error: "examId wajib" }, { status: 400 });
  const r = await prisma.submission.deleteMany({
    where: { examId, ...(kelas ? { student: { ruangKelas: kelas } } : {}) },
  });
  return Response.json({ ok: true, deleted: r.count });
}

// Reset sesi peserta tanpa menghapus jawaban (buka ulang ujian & lepas kunci perangkat)
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const examId = String(body.examId || "").trim();
  const kelas = String(body.kelas || "").trim();
  if (!examId) return Response.json({ error: "examId wajib" }, { status: 400 });

  const r = await prisma.submission.updateMany({
    where: { examId, ...(kelas ? { student: { ruangKelas: kelas } } : {}) },
    data: {
      selesai: null,
      mulai: new Date(),
      deviceId: null,
      swapCode: null,
      swapExpiresAt: null,
      swapRequesterDeviceId: null,
    },
  });
  return Response.json({ ok: true, updated: r.count });
}
