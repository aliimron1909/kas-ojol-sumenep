# Aplikasi Android (Capacitor)

APK adalah cangkang yang membuka situs produksi (`APP_URL`), jadi fitur web ikut terbarui tanpa
memasang ulang APK. APK dibangun di GitHub (workflow **Build APK Native**), cukup dari HP.
Tidak ada rahasia di dalam APK.

## Sekali saja: kunci tanda tangan
Buat keystore (atau pakai yang ada), lalu simpan sebagai **Settings → Secrets and variables → Actions → Secrets**:

| Nama | Isi |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | isi keystore dalam Base64 |
| `ANDROID_KEYSTORE_PASSWORD` | kata sandi keystore |
| `ANDROID_KEY_ALIAS` | alias kunci |
| `ANDROID_KEY_PASSWORD` | kata sandi kunci (boleh sama dengan kata sandi keystore) |

Jangan commit keystore. Tanpa secret ini, workflow memakai kunci sementara: hasilnya hanya di
**Artifacts** (tidak dirilis) dan tidak bisa menimpa APK yang dirilis resmi.

## Alamat situs
Bawaan: `https://kasojolsumenep.my.id`. Untuk mengganti tanpa mengubah kode, buat
**Variables → APP_URL** (bukan secret) berisi alamat `https://...`.

## Membangun
- Tiap push dibangun untuk memastikan lolos kompilasi.
- Push ke `main` (merge PR) otomatis terbit di **Releases** (`kas-ojol-sumenep-v<versi>.apk`, mis. `kas-ojol-sumenep-v1.3.2.apk`) bila kunci sudah diisi.
- Manual: **Actions → Build APK Native → Run workflow**.

Unduh APK dari Releases di HP lalu pasang (izinkan "pasang dari sumber ini"). `versionCode`
naik otomatis tiap build; `versionName` diambil dari `package.json`.

## Perilaku aplikasi
- Tombol Kembali mundur satu halaman; di halaman awal aplikasi dikecilkan.
- Status bar dan navigation bar mengikuti tema Terang/Gelap aplikasi.
- Ekspor CSV/PDF tersimpan di folder **Unduhan** (Android 10+) atau lewat menu bagikan (lebih lama).
- Login tetap tersimpan (cookie) selama 7 hari.
