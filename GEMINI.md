# Aturan Workspace Zumsada CBT

- **Jangan jalankan `git commit` atau `git push` secara otomatis**, kecuali diminta secara eksplisit oleh pengguna.
- **Saran Pesan Commit Wajib:** Setiap kali melakukan perubahan kode pada workspace, selalu sertakan saran pesan commit di akhir respons menggunakan **bahasa Indonesia yang formal, jelas, ringkas, dan sesuai kaidah bahasa yang baik** (misal: `Perbaiki pengiriman akhir ujian dan optimalkan penyimpanan jawaban otomatis`) agar pengguna dapat langsung menyalin dan memakainya.

## Konteks Sekolah (SMKS NU 2 Kedungpring / Skanada)

- **Identitas Sekolah:** SMKS NU 2 Kedungpring (sebutan: **Skanada**), Jl. Pramuka No. 03 Blawirejo, Kec. Kedungpring, Kab. Lamongan, Kode Pos 62272, Telp/WA `082139998303`, Email `smknukedungpring@gmail.com`, NPSN `20554381`, Akreditasi `A`.
- **6 Konsentrasi Keahlian / Jurusan:**
  1. Teknik Kendaraan Ringan (`TKR`)
  2. Teknik Sepeda Motor (`TSM`)
  3. Teknik Komputer & Jaringan (`TKJ`)
  4. Bisnis Digital (`BISDIG`)
  5. Desain Komunikasi Visual (`DKV`)
  6. Desain dan Produksi Busana (`DPB`)
- **Sistem Rombel & Kelas Heterogen:** Mendukung tingkat `X`, `XI`, `XII` dengan jumlah rombel alfabet fleksibel (`A`, `B`, `C`, dst. sesuai jumlah siswa). Satu rombel dapat berisi campuran jurusan (misal `XII-A` berisi `TKJ`, `TKR`, dan `BISDIG`), sehingga target ujian kejuruan perlu mendukung filter per jurusan.
- **GTK:** Satu guru dapat merangkap banyak jabatan/tugas (guru mapel, penanggung jawab ruang/wali kelas, panitia, proktor, dsb).

## Arah Pengembangan & Arsitektur Teknis

- **Peran & Mode Ujian:** Mendukung akun khusus per guru mapel (di samping admin/panitia), serta melayani ujian resmi ketat di sekolah (STS, ASAS, dll.) maupun latihan/ulangan harian santai di rumah.
- **Konten & Tipe Soal:** Untuk saat ini memakai tipe `PG` dan `ISIAN` (arsitektur siap diperluas ke tipe soal lain). Mendukung gambar soal, teks Arab (RTL), dan rumus Matematika (LaTeX/KaTeX). Prioritas import soal: Word (`.docx`) dan Excel.
- **Pengaturan Keamanan & Tukar Perangkat:** Anti-cheat dikelola sebagai saklar global (tanpa deteksi `MUAT_ULANG`), dan kode tukar perangkat berlaku tanpa batas waktu kadaluarsa.
- **Login Siswa:** Bertahap dari data seadanya saat ini menuju standar CBT Nasional (NISN/username, password, token ujian) bila data sudah lengkap.
- **Stack Infrastruktur Target:** Next.js + TypeScript + Tailwind CSS (Vercel Hobby), Neon PostgreSQL (database), Cloudflare R2 (media gambar), dan Upstash Redis (heartbeat status live monitoring).
- **Komponen UI Select / Dropdown:** Seluruh komponen pemilihan (`<select>`) dilarang memakai `<select>` bawaan browser; wajib menggunakan **Custom Select / Dropdown Select (Listbox)** agar tampilan konsisten, modern, dan mendukung mode terang/gelap di semua browser.
