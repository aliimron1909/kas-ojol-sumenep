import { formatRupiah, normalizeWhatsapp } from "./format";

/** Pesan pengingat iuran yang sopan untuk dikirim ke satu anggota. */
export function reminderMessage(nama: string, months: number, owed: number): string {
  return (
    `Assalamualaikum ${nama}, ini pengingat dari kas Ojol Sumenep. ` +
    `Iuran Anda tercatat belum dibayar ${months} bulan (${formatRupiah(owed)}). ` +
    `Mohon dilunasi ke bendahara bila berkenan. Jika sudah membayar, abaikan pesan ini. Terima kasih.`
  );
}

/** Tautan WhatsApp langsung ke nomor anggota; null bila nomor tidak ada atau tidak valid. */
export function reminderLink(whatsapp: string | null | undefined, text: string): string | null {
  const number = normalizeWhatsapp(whatsapp);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
