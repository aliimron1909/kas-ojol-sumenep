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

export type GroupReminderRow = { nomorUrut: number; nama: string; months: number; owed: number };

/** Pesan pengingat untuk grup WhatsApp: daftar penunggak beserta total. */
export function buildGroupReminder(rows: GroupReminderRow[], year: number, dateLabel: string): string {
  const total = rows.reduce((s, r) => s + r.owed, 0);
  if (rows.length === 0) return `Kas Ojol Sumenep (${dateLabel}): semua anggota aktif sudah lunas tahun ${year}. Alhamdulillah, terima kasih.`;
  const list = rows.map((r) => `${r.nomorUrut}. ${r.nama} - ${r.months} bulan (${formatRupiah(r.owed)})`);
  return [
    `*Pengingat Iuran Kas Ojol Sumenep*`,
    `Per ${dateLabel}, tahun ${year}`,
    "",
    "Anggota yang belum membayar:",
    ...list,
    "",
    `Total belum dibayar: ${formatRupiah(total)} dari ${rows.length} anggota.`,
    "Mohon dilunasi ke bendahara bila berkenan. Jika sudah membayar, abaikan pesan ini. Terima kasih.",
  ].join("\n");
}

/** Kunci penanda harian "sudah diingatkan" di perangkat. */
export function reminderDayKey(dayIso: string): string {
  return `kas_diingatkan_${dayIso}`;
}
