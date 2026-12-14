import { memberPaymentMessage, paymentLink } from "./payment";
import { monthsLabel } from "./receipt";

export function memberPaymentLink(nomorUrut: number, nama: string, months: number, owed: number): string {
  return paymentLink(memberPaymentMessage(nomorUrut, nama, months, owed));
}

export type MyPaymentRow = { trxCode: string; paidAt: Date; total: number; monthsLabel: string; year: number };

/** Kelompokkan baris iuran per transaksi (kode dasar), terbaru di atas. */
export function myPaymentRows(
  payments: Array<{ trxCode: string; paidAt: Date; amount: number; month: number }>,
  year: number,
): MyPaymentRow[] {
  const groups = new Map<string, { paidAt: Date; total: number; months: number[] }>();
  for (const p of payments) {
    const g = groups.get(p.trxCode) ?? { paidAt: p.paidAt, total: 0, months: [] };
    g.total += p.amount;
    g.months.push(p.month);
    groups.set(p.trxCode, g);
  }
  return [...groups.entries()]
    .map(([trxCode, g]) => ({ trxCode, paidAt: g.paidAt, total: g.total, monthsLabel: monthsLabel(year, g.months), year }))
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());
}
