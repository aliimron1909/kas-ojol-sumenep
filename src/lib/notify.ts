import { formatRupiah } from "./format";

/** Tanggal pengingat tiap bulan (pukul 09.00) selama masih ada tunggakan. */
export const NOTIFY_DAYS = "1,10,20";
export const NOTIFY_STORAGE_KEY = "kas_pengingat_iuran";

/** Isi notifikasi sesuai tunggakan anggota; null bila sudah lunas (tidak perlu pengingat). */
export function reminderNotification(arrears: number, owed: number): { title: string; body: string } | null {
  if (arrears <= 0) return null;
  return {
    title: "Pengingat iuran kas",
    body: `Anda belum membayar iuran ${arrears} bulan (${formatRupiah(owed)}). Bayar lewat WhatsApp bendahara dari menu Data saya.`,
  };
}
