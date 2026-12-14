export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function sessionRevokeKey(userId: number): string {
  return `sessions_valid_from:${userId}`;
}

/** Waktu sesi diterbitkan, dihitung dari masa berlaku token (token tidak menyimpan waktu terbit). */
export function issuedAtFromExp(expMs: number): number {
  return expMs - SESSION_TTL_SECONDS * 1000;
}

/** Sesi dicabut bila terbit sebelum waktu "keluar dari semua perangkat". Nilai tidak valid diabaikan. */
export function isSessionRevoked(expMs: number, validFromRaw: string | null): boolean {
  if (!validFromRaw) return false;
  const validFrom = Number(validFromRaw);
  if (!Number.isFinite(validFrom)) return false;
  return issuedAtFromExp(expMs) < validFrom;
}
