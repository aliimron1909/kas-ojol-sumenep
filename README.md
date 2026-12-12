# Kas Ojol Sumenep

Aplikasi pencatatan kas iuran bulanan komunitas ojol Sumenep (web/PWA dan Android).

Status: kerangka awal. Fitur dikerjakan bertahap lewat Pull Request.

## Persiapan (semua bisa dari HP)

1. **Neon**: buat proyek PostgreSQL, salin connection string sebagai `DATABASE_URL`.
2. **Vercel**: impor repo ini, lalu isi Environment Variables `DATABASE_URL`, `AUTH_SECRET` (teks acak panjang), dan kata sandi seed (lihat `.env.example`).
3. Migrasi dan seed database dijalankan lewat GitHub Actions (ditambahkan pada PR berikutnya).

Pedoman kerja: lihat `CLAUDE.md`.
