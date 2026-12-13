export const AVATAR_PREFIX = "data:image/jpeg;base64,";
export const AVATAR_MAX_BYTES = 150 * 1024;

/** Periksa foto profil (data URL JPEG hasil kecilkan di HP). Mengembalikan base64 bersih atau pesan galat. */
export function validateAvatarDataUrl(raw: unknown): { ok: true; base64: string; bytes: number } | { ok: false; error: string } {
  const text = String(raw ?? "");
  if (!text.startsWith(AVATAR_PREFIX)) return { ok: false, error: "Format foto tidak didukung" };
  const base64 = text.slice(AVATAR_PREFIX.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    return { ok: false, error: "Foto rusak, coba pilih foto lain" };
  }
  // Berkas JPEG selalu diawali FF D8 FF, yaitu "/9j/" dalam base64.
  if (!base64.startsWith("/9j/")) return { ok: false, error: "Foto harus berformat JPEG" };
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const bytes = (base64.length / 4) * 3 - padding;
  if (bytes > AVATAR_MAX_BYTES) return { ok: false, error: "Foto terlalu besar" };
  return { ok: true, base64, bytes };
}
