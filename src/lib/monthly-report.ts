import { DEFAULT_MONTHLY_AMOUNT } from "./constants";
import { formatRupiah } from "./format";
import { MONTH_NAMES, type MatrixRow } from "./kas";
import { filterLedger, formatShortDate, ledgerTotals, type LedgerRow } from "./ledger";

export type MonthlyReport = {
  text: string;
  masuk: number;
  keluar: number;
  saldoAkhir: number;
  arrearsCount: number;
};

/** "2026-12" -> {year, month}; nilai tidak sah -> null. */
export function parseMonthParam(value: unknown): { year: number; month: number } | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  return year >= 2000 && year <= 2100 ? { year, month: Number(m[2]) } : null;
}

/**
 * Laporan bulanan siap kirim ke WhatsApp (format *tebal*).
 * matrix harus dihitung dengan bulan laporan sebagai "sekarang" agar tunggakan sampai bulan itu.
 */
export function buildMonthlyReport(input: {
  year: number;
  month: number;
  ledger: LedgerRow[];
  matrix: MatrixRow[];
  monthlyAmount?: number;
}): MonthlyReport {
  const { year, month, ledger, matrix } = input;
  const monthlyAmount = input.monthlyAmount ?? DEFAULT_MONTHLY_AMOUNT;
  const monthName = MONTH_NAMES[month - 1];

  const inMonth = filterLedger(ledger, { year, month });
  const totals = ledgerTotals(inMonth);
  const endOfMonth = `${year}-${String(month).padStart(2, "0")}-31`;
  let saldoAkhir = 0;
  for (const row of ledger) if (row.date <= endOfMonth) saldoAkhir = row.saldo;

  const expenses = inMonth.filter((r) => r.type === "keluar");
  const arrears = matrix
    .filter((m) => m.isActive && m.arrears > 0)
    .sort((a, b) => b.arrears - a.arrears || a.nomorUrut - b.nomorUrut);
  const owedTotal = arrears.reduce((sum, m) => sum + m.arrears * monthlyAmount, 0);

  const lines: string[] = [];
  lines.push("*LAPORAN KAS OJOL SUMENEP*");
  lines.push(`${monthName} ${year}`);
  lines.push("");
  lines.push(`Saldo kas akhir bulan: *${formatRupiah(saldoAkhir)}*`);
  lines.push(`Pemasukan iuran: ${formatRupiah(totals.masuk)}`);
  lines.push(`Kas keluar: ${formatRupiah(totals.keluar)}`);
  if (expenses.length > 0) {
    lines.push("");
    lines.push("*Rincian kas keluar*");
    for (const e of expenses) lines.push(`- ${formatShortDate(e.date)} ${e.uraian}: ${formatRupiah(e.amount)}`);
  }
  lines.push("");
  if (arrears.length === 0) {
    lines.push("*Iuran belum dibayar*");
    lines.push("Semua anggota aktif sudah lunas.");
  } else {
    lines.push(`*Iuran belum dibayar* (Januari - ${monthName} ${year}): ${arrears.length} anggota`);
    arrears.forEach((m, i) => {
      lines.push(`${i + 1}. ${m.nama}: ${m.arrears} bulan (${formatRupiah(m.arrears * monthlyAmount)})`);
    });
    lines.push(`Total sekitar ${formatRupiah(owedTotal)}`);
  }
  lines.push("");
  lines.push("Mohon segera dilunasi. Terima kasih.");

  return { text: lines.join("\n"), masuk: totals.masuk, keluar: totals.keluar, saldoAkhir, arrearsCount: arrears.length };
}
