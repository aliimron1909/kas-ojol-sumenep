/** Warna tunggakan: paling sedikit kuning muda, paling lama merah (skala relatif terhadap tunggakan terlama). */
export function arrearsHue(months: number, maxMonths: number): number {
  const YELLOW = 52;
  if (months <= 1 || maxMonths <= 1) return YELLOW;
  const t = Math.min(1, (months - 1) / (maxMonths - 1));
  return Math.round(YELLOW * (1 - t));
}

/** Warna latar tembus pandang dan garis tepi, aman untuk tema terang dan gelap. */
export function arrearsTone(months: number, maxMonths: number): { bg: string; stripe: string } {
  const h = arrearsHue(months, maxMonths);
  return { bg: `hsla(${h}, 95%, 55%, 0.2)`, stripe: `hsl(${h}, 90%, 50%)` };
}
