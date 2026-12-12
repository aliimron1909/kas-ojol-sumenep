/** Format angka ke rupiah, mis. 1930000 -> "Rp 1.930.000". */
export function formatRupiah(value: number): string {
  const negative = value < 0;
  const digits = String(Math.abs(Math.round(value)));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}Rp ${grouped}`;
}

/**
 * Normalisasi nomor WhatsApp ke format 62xxxxxxxxx.
 * Mengembalikan null bila kosong atau tidak masuk akal.
 */
export function normalizeWhatsapp(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  if (!digits.startsWith("62")) return null;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}
