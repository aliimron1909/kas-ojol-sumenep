import { DEFAULT_MONTHLY_AMOUNT } from "./constants";

export const MONTHLY_AMOUNT_KEY = "monthly_amount";
export const MIN_MONTHLY_AMOUNT = 1000;
export const MAX_MONTHLY_AMOUNT = 1_000_000;

/** Nominal iuran dari pengaturan; nilai rusak atau kosong memakai nominal bawaan. */
export function parseMonthlyAmount(raw: string | null | undefined): number {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= MIN_MONTHLY_AMOUNT && n <= MAX_MONTHLY_AMOUNT ? n : DEFAULT_MONTHLY_AMOUNT;
}

/** Periksa isian nominal baru (hanya angka, kelipatan Rp500). */
export function validateMonthlyAmountInput(raw: unknown): { ok: true; amount: number } | { ok: false; error: string } {
  const text = String(raw ?? "").replace(/[.\s]/g, "");
  if (!/^\d{1,8}$/.test(text)) return { ok: false, error: "Isi nominal dengan angka saja" };
  const amount = Number(text);
  if (amount < MIN_MONTHLY_AMOUNT || amount > MAX_MONTHLY_AMOUNT) {
    return { ok: false, error: `Nominal harus antara ${MIN_MONTHLY_AMOUNT} dan ${MAX_MONTHLY_AMOUNT}` };
  }
  if (amount % 500 !== 0) return { ok: false, error: "Nominal harus kelipatan Rp500" };
  return { ok: true, amount };
}
