/** Skala sumbu Y yang rapi: batas atas dan garis bantu di kelipatan 1, 2, atau 5 (mis. 100jt, 200jt, 300jt). */
export function niceScale(maxValue: number, lines = 3): { top: number; ticks: number[] } {
  const max = maxValue > 0 ? maxValue : 100_000;
  const raw = max / lines;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * pow;
  const count = Math.max(1, Math.ceil(max / step));
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
  return { top: step * count, ticks };
}

function trimDecimal(n: number): string {
  return (Math.round(n * 10) / 10).toString().replace(".", ",");
}

/** Label sumbu singkat: 0 -> "0rb", 50000 -> "50rb", 1500000 -> "1,5jt". */
export function axisLabel(value: number): string {
  if (value >= 1_000_000) return `${trimDecimal(value / 1_000_000)}jt`;
  return `${trimDecimal(value / 1_000)}rb`;
}

/** Tahun yang boleh dipilih untuk grafik: dari tahun data tertua sampai tahun berjalan (tidak melewati tahun ini). */
export function clampChartYear(requested: number, currentYear: number, earliestYear: number): number {
  const first = Math.min(earliestYear, currentYear);
  if (!Number.isInteger(requested)) return currentYear;
  return Math.min(currentYear, Math.max(first, requested));
}
