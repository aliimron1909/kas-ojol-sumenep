# Membuat kunci Android dari HP

Kunci (keystore) dibutuhkan agar APK bisa ditandatangani dan diperbarui. Cukup sekali.

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   Pilih hanya repo ini, izin **Repository permissions → Secrets: Read and write**, masa berlaku pendek (mis. 7 hari). Salin tokennya.
2. Repo → **Settings → Secrets and variables → Actions** → buat dua secret:
   - `GH_PAT` = token dari langkah 1
   - `ANDROID_KEYSTORE_PASSWORD` = kata sandi buatan Anda (minimal 8 karakter; **catat di tempat aman**)
3. **Actions → Buat Kunci Android → Run workflow** (sekali saja). Workflow membuat keystore dan mengisi
   `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` otomatis.
4. Unduh artifact **cadangan-kunci-terenkripsi** dan simpan bersama kata sandi tadi. Tanpa keystore, APK tidak bisa diperbarui.
5. Hapus secret `GH_PAT` dan cabut tokennya (Developer settings → Tokens → Delete).
