import { prisma } from "@/lib/db";
import { getAdminId, hashPassword, unauthorized, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const id = await getAdminId();
  if (!id) return unauthorized();
  const admin = await prisma.adminUser.findUnique({
    where: { id },
    select: { username: true, updatedAt: true },
  });
  if (!admin) return unauthorized();
  return Response.json({ admin });
}

export async function PATCH(req: Request) {
  const id = await getAdminId();
  if (!id) return unauthorized();

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || "").trim();
  const newUsername = String(body.username || "").trim();
  const newPassword = String(body.newPassword || "").trim();

  const admin = await prisma.adminUser.findUnique({ where: { id } });
  if (!admin) return unauthorized();

  if (!verifyPassword(currentPassword, admin.passwordHash)) {
    return Response.json({ error: "Password saat ini salah" }, { status: 400 });
  }

  if (newUsername.length < 3) {
    return Response.json({ error: "Username minimal 3 karakter" }, { status: 400 });
  }

  if (newPassword && newPassword.length < 4) {
    return Response.json({ error: "Password baru minimal 4 karakter" }, { status: 400 });
  }

  const data: { username: string; passwordHash?: string } = { username: newUsername };
  if (newPassword) data.passwordHash = hashPassword(newPassword);

  try {
    await prisma.adminUser.update({ where: { id }, data });
    return Response.json({ ok: true, username: newUsername });
  } catch {
    return Response.json({ error: "Username sudah dipakai" }, { status: 400 });
  }
}
