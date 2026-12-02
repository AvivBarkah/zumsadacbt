import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };
const existing = g.prisma;
// Jika PrismaClient lama di cache dev belum punya model terbaru, buat ulang
export const prisma =
  existing && "questionBank" in existing ? existing : new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
