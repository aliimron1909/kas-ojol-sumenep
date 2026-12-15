import { BENDAHARA_WHATSAPP } from "./payment";

export const APP_PUBLIC_URL = "https://kasojolsumenep.my.id";

/** Pesan permintaan akun dari anggota ke bendahara (anggota melengkapi nama dan nomor urut). */
export function accountRequestMessage(): string {
  return "Assalamualaikum, saya anggota Ojol Sumenep ingin minta akun aplikasi Kas Ojol Sumenep.\n\nNama lengkap: \nNomor urut anggota (jika tahu): ";
}

export function accountRequestLink(): string {
  return `https://wa.me/${BENDAHARA_WHATSAPP}?text=${encodeURIComponent(accountRequestMessage())}`;
}

/** Usulan username dari nama: huruf kecil tanpa spasi, ditambah nomor urut; 3-30 karakter. */
export function suggestUsername(nama: string, nomorUrut: number): string {
  const first = nama
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18);
  const base = first.length >= 2 ? first : "anggota";
  return `${base}${nomorUrut}`.slice(0, 30);
}

const PASSWORD_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

/** Kata sandi awal acak 8 karakter tanpa huruf yang mudah tertukar. */
export function generatePassword(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 8; i += 1) out += PASSWORD_CHARS[Math.floor(random() * PASSWORD_CHARS.length)];
  return out;
}

/** Pesan WhatsApp berisi username dan kata sandi awal untuk anggota. */
export function credentialMessage(nama: string, username: string, password: string): string {
  return [
    `Assalamualaikum ${nama}, akun aplikasi Kas Ojol Sumenep Anda sudah dibuat.`,
    "",
    `Alamat: ${APP_PUBLIC_URL}`,
    `Username: ${username}`,
    `Kata sandi awal: ${password}`,
    "",
    "Setelah masuk, mohon segera ganti kata sandi di menu Akun. Jangan bagikan kata sandi ke orang lain.",
  ].join("\n");
}

export const BULK_BATCH_SIZE = 25;

/** Username unik: bila sudah dipakai, tambahkan angka di belakang (tetap maksimal 30 karakter). */
export function uniqueUsername(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i += 1) {
    const suffix = String(i);
    const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base.slice(0, 24)}${Date.now() % 1000000}`;
}
