import crypto from "node:crypto";

export function normalizeJurusan(j: string): string {
  const s = (j || "").trim().toUpperCase().replace(/\s+/g, " ");
  if (/^BISDIG(\s*\d+)?$/.test(s)) return "BISDIG";
  return s;
}

/** Ubah nama menjadi Title Case (huruf awal tiap kata kapital). */
export function normalizeNama(nama: string): string {
  return (nama || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
}

/** "XII-A" -> "XII", "XI-C" -> "XI", "X-A" -> "X" */
export function tingkatOf(kelas: string): string | null {
  const m = kelas.trim().toUpperCase().match(/^(XII|XI|X)\b/);
  return m ? m[1] : null;
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const r = mulberry32(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function randomSeed() {
  return crypto.randomInt(1, 2 ** 31 - 1);
}

export function clientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

export const LETTERS = ["A", "B", "C", "D", "E"];
