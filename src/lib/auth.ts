import crypto from "node:crypto";
import { cookies } from "next/headers";

let warnedMissingSecret = false;
const SECRET = () => {
  const s = process.env.SESSION_SECRET;
  if (!s) {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build" &&
      !warnedMissingSecret
    ) {
      warnedMissingSecret = true;
      console.error(
        "[PERINGATAN KEAMANAN] SESSION_SECRET belum diatur di environment produksi! Segera atur SESSION_SECRET agar token sesi tidak menggunakan secret default."
      );
    }
    return "dev-secret-change-me";
  }
  return s;
};
export const ADMIN_COOKIE = "cbt_admin";
export const STUDENT_COOKIE = "cbt_sid";
export const DEVICE_COOKIE = "cbt_device";

export function makeDeviceToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function sign(v: string) {
  return crypto.createHmac("sha256", SECRET()).update(v).digest("hex");
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function makeAdminToken(adminId: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 jam
  const v = `${adminId}.${exp}`;
  return `${v}.${sign(v)}`;
}

export function getAdminIdFromToken(t?: string | null): string | null {
  if (!t) return null;
  const parts = t.split(".");
  if (parts.length !== 3) return null;
  const [adminId, exp, sig] = parts;
  const v = `${adminId}.${exp}`;
  const good = sign(v);
  if (sig.length !== good.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  if (Number(exp) <= Date.now()) return null;
  return adminId;
}

export function makeStudentToken(submissionId: string) {
  return `${submissionId}.${sign(submissionId)}`;
}

export function getStudentIdFromToken(t?: string | null): string | null {
  if (!t) return null;
  const dot = t.indexOf(".");
  if (dot <= 0) return null;
  const submissionId = t.slice(0, dot);
  const sig = t.slice(dot + 1);
  const good = sign(submissionId);
  if (sig.length !== good.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  return submissionId;
}

export async function getAdminId() {
  const c = await cookies();
  return getAdminIdFromToken(c.get(ADMIN_COOKIE)?.value);
}

export async function isAdmin() {
  return !!(await getAdminId());
}

export async function unauthorized() {
  return Response.json({ error: "Tidak diizinkan" }, { status: 401 });
}
