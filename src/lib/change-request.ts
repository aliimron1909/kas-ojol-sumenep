import { normalizeWhatsapp } from "./format";

export type ChangeInput = { memberId: number; nama: string | null; whatsapp: string | null; note: string | null };

/** Memeriksa usulan dari anggota. Minimal salah satu: nama baru atau nomor WhatsApp baru. */
export function validateChangeRequest(raw: {
  memberId: unknown;
  nama: unknown;
  whatsapp: unknown;
  note: unknown;
}): { ok: true; value: ChangeInput } | { ok: false; error: string } {
  const memberId = Number(raw.memberId);
  if (!Number.isInteger(memberId) || memberId <= 0) return { ok: false, error: "Pilih nama Anda dari daftar" };

  const nama = String(raw.nama ?? "").replace(/\s+/g, " ").trim();
  const wa = String(raw.whatsapp ?? "").trim();
  if (!nama && !wa) return { ok: false, error: "Isi nama baru atau nomor WhatsApp baru" };
  if (nama && (nama.length < 2 || nama.length > 60)) return { ok: false, error: "Nama harus 2 sampai 60 karakter" };

  let whatsapp: string | null = null;
  if (wa) {
    whatsapp = normalizeWhatsapp(wa);
    if (!whatsapp) return { ok: false, error: "Nomor WhatsApp tidak valid" };
  }

  const note = String(raw.note ?? "").replace(/\s+/g, " ").trim();
  if (note.length > 200) return { ok: false, error: "Catatan maksimal 200 karakter" };

  return { ok: true, value: { memberId, nama: nama || null, whatsapp, note: note || null } };
}

/** Usulan yang tidak mengubah apa pun (sama dengan data sekarang) tidak perlu diajukan. */
export function isNoChange(
  current: { nama: string; whatsappNumber: string | null },
  input: { nama: string | null; whatsapp: string | null },
): boolean {
  const sameNama = input.nama === null || input.nama === current.nama;
  const sameWa = input.whatsapp === null || input.whatsapp === current.whatsappNumber;
  return sameNama && sameWa;
}

/** Ringkasan untuk log audit dan tampilan. */
export function describeChange(
  current: { nama: string; whatsappNumber: string | null },
  input: { nama: string | null; whatsapp: string | null },
): string {
  const parts: string[] = [];
  if (input.nama !== null && input.nama !== current.nama) parts.push(`nama "${current.nama}" menjadi "${input.nama}"`);
  if (input.whatsapp !== null && input.whatsapp !== current.whatsappNumber) {
    parts.push(`nomor WhatsApp ${current.whatsappNumber ?? "(kosong)"} menjadi ${input.whatsapp}`);
  }
  return parts.join(" dan ");
}
