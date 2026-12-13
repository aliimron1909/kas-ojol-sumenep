import { formatRupiah, normalizeWhatsapp } from "./format";

/** Nomor WhatsApp bendahara untuk pembayaran iuran. */
export const BENDAHARA_WHATSAPP = normalizeWhatsapp("+62 852-3030-4386") ?? "6285230304386";

export function paymentLink(text: string): string {
  return `https://wa.me/${BENDAHARA_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/** Pesan pembayaran umum (tombol di atas daftar). */
export function generalPaymentMessage(): string {
  return "Assalamualaikum, saya ingin membayar iuran kas Ojol Sumenep.";
}

/** Pesan pembayaran untuk satu anggota yang menunggak. */
export function memberPaymentMessage(nomorUrut: number, nama: string, months: number, owed: number): string {
  return (
    `Assalamualaikum, saya ${nama} (anggota no. ${nomorUrut}) ingin membayar iuran kas Ojol Sumenep ` +
    `untuk ${months} bulan (${formatRupiah(owed)}).`
  );
}
