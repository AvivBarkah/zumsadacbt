import { cookies } from "next/headers";
import { ADMIN_COOKIE, checkPassword, makeAdminToken } from "@/lib/auth";

let fails = 0;
let lockUntil = 0;

export async function POST(req: Request) {
  if (Date.now() < lockUntil)
    return Response.json({ error: "Terlalu banyak percobaan. Coba lagi sebentar." }, { status: 429 });
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!checkPassword(String(password || ""))) {
    if (++fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; }
    return Response.json({ error: "Password salah" }, { status: 401 });
  }
  fails = 0;
  (await cookies()).set(ADMIN_COOKIE, makeAdminToken(), {
    httpOnly: true, sameSite: "lax", path: "/",
    secure: !!process.env.VERCEL, maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return Response.json({ ok: true });
}
