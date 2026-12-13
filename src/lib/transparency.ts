import { randomBytes, timingSafeEqual } from "node:crypto";
import { DEFAULT_MONTHLY_AMOUNT } from "./constants";
import type { MatrixRow } from "./kas";

/** Token tautan Kas Terbuka: 24 byte acak => 32 karakter URL-safe. */
export function generatePublicToken(bytes: (n: number) => Uint8Array = (n) => randomBytes(n)): string {
  return Buffer.from(bytes(24)).toString("base64url");
}

export function isValidTokenShape(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{32}$/.test(token);
}

export function tokensEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type ArrearsRow = { nomorUrut: number; nama: string; months: number; owed: number };

/** Daftar penunggak (anggota aktif): paling lama menunggak di atas, lalu nomor urut. */
export function buildArrearsList(matrix: MatrixRow[], monthlyAmount: number = DEFAULT_MONTHLY_AMOUNT): ArrearsRow[] {
  return matrix
    .filter((m) => m.isActive && m.arrears > 0)
    .map((m) => ({ nomorUrut: m.nomorUrut, nama: m.nama, months: m.arrears, owed: m.arrears * monthlyAmount }))
    .sort((a, b) => b.months - a.months || a.nomorUrut - b.nomorUrut);
}

export function totalOwed(rows: ArrearsRow[]): number {
  return rows.reduce((sum, r) => sum + r.owed, 0);
}
