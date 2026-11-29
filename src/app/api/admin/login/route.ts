import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { ADMIN_COOKIE, hashPassword, makeAdminToken, verifyPassword } from "@/lib/auth";

let fails = 0;
let lockUntil = 0;

export async function POST(req: Request) {
  if (Date.now() < lockUntil)
    return Response.json(
      { error: "Terlalu banyak percobaan. Coba lagi 1 menit lagi." },
      { status: 429 }
    );

  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "").trim();

  if (!username || !password) {
    return Response.json({ error: "Username dan password wajib diisi" }, { status: 400 });
  }

  try {
    // Pastikan akun default ada jika tabel masih kosong
    if ((await prisma.adminUser.count()) === 0) {
      await prisma.adminUser.create({
        data: { username: "zumsada", passwordHash: hashPassword("skanada2026") },
      });
    }

    const admin = await prisma.adminUser.findUnique({ where: { username } });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      if (++fails >= 5) {
        lockUntil = Date.now() + 60000;
        fails = 0;
      }
      return Response.json({ error: "Username atau password salah" }, { status: 401 });
    }

    fails = 0;
    (await cookies()).set(ADMIN_COOKIE, makeAdminToken(admin.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: !!process.env.VERCEL,
      maxAge: 60 * 60 * 12,
    });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("Login error:", e);
    return Response.json(
      { error: "Gagal terhubung ke database. Coba restart npm run dev." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  (await cookies()).set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return Response.json({ ok: true });
}
