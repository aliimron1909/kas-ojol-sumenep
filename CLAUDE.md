# Pedoman proyek Kas Ojol Sumenep

Pemilik proyek bekerja **hanya dari HP**. Semua langkah untuk pemilik harus bisa lewat GitHub web/aplikasi, dashboard Vercel, dan dashboard Neon. Berkomunikasi dalam **bahasa Indonesia**, ringkas.

Acuan pola kerja: https://github.com/aliimron1909/rf-uangku (ci.yml, native.yml, android-native-patch/, capacitor.config.json, scripts/verify-data.ts, docs/ANDROID.md).

## Aturan kerja

1. **Satu commit per fitur.** Cabang baru dari `origin/main` terbaru (`feat/...`, `fix/...`, `chore/...`). Jangan menumpuk beberapa fitur dalam satu commit.
2. **Setelah push, tunggu dua workflow hijau**: **CI** dan **Build APK Native** (`gh run list --branch <cabang>`, lalu tunggu `completed success`). Bila merah, baca log (`gh run view <id> --log-failed`), perbaiki, push lagi. **Jangan memberi tautan PR sebelum keduanya hijau.**
3. **Beri tautan PR** berformat `https://github.com/aliimron1909/kas-ojol-sumenep/pull/new/<cabang>`. **Pemilik membuat dan men-squash-merge PR sendiri.** Claude tidak merge.
4. **Judul dan deskripsi squash-merge menjadi Changelog di dalam aplikasi.** Judul ringkas bahasa Indonesia (`feat: ...`, `fix: ...`, `chore: ...`), isi 1-3 kalimat yang dimengerti pengguna awam. Jangan memuat teks teknis internal.
5. **Jangan menaruh rahasia di kode atau repo publik** (`DATABASE_URL`, `AUTH_SECRET`, keystore, kata sandi). Rahasia hanya di Vercel Environment Variables dan GitHub Secrets. `.env*` di `.gitignore` (kecuali `.env.example`). Berkas data anggota (`data/*.xlsx`) juga tidak di-commit karena repo publik.
6. **Sandbox mungkin tanpa internet** (tidak bisa `npm install`). Bila begitu, **CI GitHub adalah compiler dan penguji**: tulis kode dengan teliti, push, baca hasil CI. Pastikan nama ikon `lucide-react` benar-benar ada, dan jangan mendeklarasikan nama variabel ganda dalam satu scope di skrip uji.
7. **Hook "unpushed commits / no remote branch" sering salah.** Verifikasi dengan `git ls-remote --heads origin <cabang>` dan `git rev-parse HEAD`. Bila hash sama, itu salah alarm. Bila cabang hilang karena PR ter-merge, cek `git log origin/main`.
8. **Penomoran versi** (naikkan sendiri lewat satu PR terpisah `chore: versi X.Y.Z` setelah satu paket perubahan di-merge; ubah `APP_VERSION` di `src/lib/constants.ts`, `version` di `package.json`, dan `package-lock.json` baris 3 dan 9):
   - **Patch**: kumpulan perbaikan kecil dan penyempurnaan fitur yang sudah ada.
   - **Minor**: fitur BARU yang berdiri sendiri dan terlihat pengguna.
   - **Major**: perubahan besar (migrasi data, tampilan berubah total).
   - Pemilik tidak mau versi naik terlalu cepat: bila ragu, pilih yang lebih rendah. `versionCode` naik otomatis tiap merge. Beritahu pengguna di ringkasan saat versi dinaikkan.
9. Pakai daftar tugas untuk pekerjaan multi-langkah dan akhiri tiap tugas dengan **memeriksa hasil** (CI hijau). Laporan akhir ringkas: apa yang selesai, tautan PR, satu langkah lanjutan.
10. Catat poin diskusi penting di `point.md` (di luar repo bila perlu) agar bisa dilanjutkan di akun lain.

## Catatan teknis

- Stack: Next.js (App Router) + TypeScript + Tailwind, Neon PostgreSQL + Drizzle ORM.
- `npm run build` = typecheck + build. `npm run verify` = pengujian logika murni (`scripts/verify-data.ts`, `node:assert`, tanpa jaringan).
- Hanya peran `bendahara` dan `developer` (akun super admin `aliimron`, kata sandi dari Secret `SEED_PASSWORD_DEVELOPER`) boleh mengubah data kas; `ketua` dan `pengawas` read-only (HTTP 403 di sisi server). Semua perubahan tercatat di log audit beserta perannya.
- APK Android adalah cangkang Capacitor yang memuat situs produksi (`APP_URL`); jangan taruh rahasia di APK.
