import { prisma } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const exams = await prisma.exam.findMany({
    orderBy: { tingkat: "asc" },
    include: { _count: { select: { questions: true, submissions: true } } },
  });
  return Response.json({ exams });
}
