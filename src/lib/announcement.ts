export const ANNOUNCEMENT_KEY = "announcement";
export const ANNOUNCEMENT_MAX = 400;

export type Announcement = { text: string; by: string; at: string };

/** Bersihkan teks pengumuman. Kosong berarti pengumuman dihapus. */
export function validateAnnouncement(raw: unknown): { ok: true; text: string } | { ok: false; error: string } {
  const text = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length > ANNOUNCEMENT_MAX) return { ok: false, error: `Pengumuman maksimal ${ANNOUNCEMENT_MAX} karakter` };
  return { ok: true, text };
}

export function serializeAnnouncement(a: Announcement): string {
  return JSON.stringify(a);
}

/** Baca pengumuman tersimpan; null bila kosong atau rusak. */
export function parseAnnouncement(raw: string | null | undefined): Announcement | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Announcement>;
    if (typeof v.text !== "string" || !v.text.trim()) return null;
    return { text: v.text, by: typeof v.by === "string" ? v.by : "", at: typeof v.at === "string" ? v.at : "" };
  } catch {
    return null;
  }
}
