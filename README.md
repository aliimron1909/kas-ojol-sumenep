# Kas Ojol Sumenep

Aplikasi pencatatan kas iuran bulanan komunitas ojol Sumenep (web/PWA dan Android).

Status: dikerjakan bertahap lewat Pull Request. Pedoman kerja: lihat `CLAUDE.md`.

## Persiapan database (semua bisa dari HP)

1. **Neon**: buat proyek PostgreSQL, salin connection string.
2. **GitHub**: Settings > Secrets and variables > Actions > New repository secret:
   - `DATABASE_URL` = connection string Neon
   - `SEED_XLSX_BASE64` = isi berkas Base64 dari `Kas Ojol Sumenep.xlsx` (dikirim terpisah oleh pembuat aplikasi, jangan di-commit)
3. **Actions** > "Database (tabel dan seed)" > Run workflow di cabang `main`. Workflow membuat tabel lalu mengisi 91 anggota dan iuran awal. Aman dijalankan berulang.
4. **Vercel**: impor repo ini, isi Environment Variables `DATABASE_URL`, `AUTH_SECRET` (teks acak panjang) dan kata sandi seed (lihat `.env.example`).
