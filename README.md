# CBT ASAS Ganjil — SMKS NU 2 Kedungpring

Next.js 15 + Prisma + Neon (PostgreSQL). Deploy ke Vercel.

## Menjalankan lokal
```
npm install
npx prisma db push      # buat tabel di Neon
npm run seed            # impor siswa.csv + buat 2 ujian (XI & XII)
npm run dev             # http://localhost:3000
```
Admin: http://localhost:3000/admin/login (password = `ADMIN_PASSWORD` di `.env`).

## Environment variable (`.env` lokal, Settings → Environment Variables di Vercel)
| Nama | Isi |
|---|---|
| `DATABASE_URL` | connection string Neon (pooled, host `-pooler`) |
| `DIRECT_URL` | connection string Neon tanpa `-pooler` (untuk migrasi) |
| `ADMIN_PASSWORD` | password login guru |
| `SESSION_SECRET` | string acak panjang |

## Deploy Vercel
1. Push repo ke GitHub (`.env` dan `siswa.csv` sudah di-`.gitignore`).
2. Vercel → Add New Project → pilih repo. Framework otomatis Next.js.
3. Isi 4 environment variable di atas, lalu Deploy.
4. Impor data siswa lewat **/admin/siswa → Impor CSV** (atau `npm run seed` dari komputer lokal).

## Alur hari ujian
1. Admin → **Ujian & Soal**: isi soal, atur bobot, centang **AKTIF**.
2. Siswa buka URL lewat Riyo Exambro → pilih kelas & nama → isi nomor peserta → mulai.
3. Admin → **Rekap**: pantau peserta, pelanggaran, unduh CSV. **Koreksi Isian** untuk soal uraian.
