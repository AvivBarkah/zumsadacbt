import crypto from "node:crypto";
import { cookies } from "next/headers";

const SECRET = () => process.env.SESSION_SECRET || "dev-secret-change-me";
export const ADMIN_COOKIE = "cbt_admin";
export const STUDENT_COOKIE = "cbt_sid";

function sign(v: string) {
  return crypto.createHmac("sha256", SECRET()).update(v).digest("hex");
}

export function makeAdminToken() {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 jam
  const v = String(exp);
  return `${v}.${sign(v)}`;
}

export function verifyAdminToken(t?: string | null) {
  if (!t) return false;
  const [v, s] = t.split(".");
  if (!v || !s) return false;
  const good = sign(v);
  if (s.length !== good.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(s), Buffer.from(good))) return false;
  return Number(v) > Date.now();
}

export async function isAdmin() {
  const c = await cookies();
  return verifyAdminToken(c.get(ADMIN_COOKIE)?.value);
}

export function checkPassword(input: string) {
  const real = process.env.ADMIN_PASSWORD || "";
  if (!real) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function unauthorized() {
  return Response.json({ error: "Tidak diizinkan" }, { status: 401 });
}
