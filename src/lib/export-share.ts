export type ExportFormat = "pdf" | "csv";

export const EXPORT_MIME: Record<ExportFormat, string> = {
  pdf: "application/pdf",
  csv: "text/csv",
};

/** Nama berkas dari header Content-Disposition; cadangan bila tidak ada. */
export function fileNameFromDisposition(header: string | null, format: ExportFormat): string {
  const m = header ? /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header) : null;
  const raw = m ? decodeURIComponent(m[1].trim()) : "";
  const clean = raw.replace(/[\\/:*?"<>|]/g, "_");
  return clean || `kas-ojol-sumenep.${format}`;
}

/** Teks pengantar saat berkas dibagikan ke WhatsApp. */
export function shareMessage(format: ExportFormat): string {
  return `Laporan kas Ojol Sumenep (${format.toUpperCase()}).`;
}

/** Tautan WhatsApp berisi teks saja (cadangan bila berkas tidak bisa dilampirkan otomatis). */
export function whatsappTextLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function publicLinkMessage(url: string): string {
  return `Kas Ojol Sumenep: lihat saldo kas, kas keluar, dan daftar iuran yang belum dibayar di sini: ${url}`;
}
