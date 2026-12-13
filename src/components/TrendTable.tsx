import { formatRupiah } from "../lib/format";
import { MONTH_NAMES, type TrendPoint } from "../lib/kas";

/** Rincian pendapatan (iuran masuk) dan kas keluar per bulan di bawah grafik. */
export default function TrendTable({ data, upToMonth }: { data: TrendPoint[]; upToMonth: number }) {
  const rows = data.filter((d) => d.month <= upToMonth);
  const income = rows.reduce((s, d) => s + d.income, 0);
  const expense = rows.reduce((s, d) => s + d.expense, 0);
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs opacity-70">
            <th className="py-1 text-left font-medium">Bulan</th>
            <th className="py-1 text-right font-medium">Pendapatan</th>
            <th className="py-1 text-right font-medium">Kas keluar</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.month} className="border-t" style={{ borderColor: "var(--border)" }}>
              <td className="py-1.5">{MONTH_NAMES[d.month - 1]}</td>
              <td className="py-1.5 text-right font-medium">{d.income ? formatRupiah(d.income) : "–"}</td>
              <td className="py-1.5 text-right" style={{ color: d.expense ? "var(--warn)" : undefined }}>
                {d.expense ? formatRupiah(d.expense) : "–"}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t font-semibold" style={{ borderColor: "var(--border)" }}>
            <td className="py-1.5">Total</td>
            <td className="py-1.5 text-right">{formatRupiah(income)}</td>
            <td className="py-1.5 text-right">{formatRupiah(expense)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
