import ExcelJS from "exceljs";

export type ImportMember = { nomorUrut: number; nama: string };
export type ImportPayment = { nomorUrut: number; year: number; month: number; amount: number };
export type ImportResult = {
  members: ImportMember[];
  payments: ImportPayment[];
  totalAmount: number;
};

// Tata letak sheet "Lembar1": baris 1 judul, baris 2 header bulan (kolom C..N),
// baris 3 dst. data anggota (kolom A = nomor, kolom B = nama).
const MONTH_HEADER_ROW_INDEX = 1;
const FIRST_DATA_ROW_INDEX = 2;
const FIRST_MONTH_COL_INDEX = 2;
const MONTH_COUNT = 12;
const SHEET_COLUMNS = 15;

export function cleanName(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function toAmount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const digits = value.replace(/\D/g, "");
    return digits ? Number(digits) : 0;
  }
  return 0;
}

function parseMonthHeader(value: unknown): { year: number; month: number } | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return { year: value.getUTCFullYear(), month: value.getUTCMonth() + 1 };
  }
  if (typeof value === "string") {
    const m = /^(\d{4})-(\d{2})/.exec(value.trim());
    if (m) return { year: Number(m[1]), month: Number(m[2]) };
  }
  return null;
}

export function isSummaryRow(value: unknown): boolean {
  return typeof value === "string" && /^\s*(jumlah|total)\b/i.test(value);
}

/** Logika murni: ubah baris-baris sheet menjadi daftar anggota dan pembayaran. */
export function buildImport(rows: unknown[][]): ImportResult {
  const header = rows[MONTH_HEADER_ROW_INDEX] ?? [];
  const months: ({ year: number; month: number } | null)[] = [];
  for (let i = 0; i < MONTH_COUNT; i += 1) {
    months.push(parseMonthHeader(header[FIRST_MONTH_COL_INDEX + i]));
  }

  const members: ImportMember[] = [];
  const payments: ImportPayment[] = [];
  const seen = new Set<number>();
  let totalAmount = 0;

  for (let r = FIRST_DATA_ROW_INDEX; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    const nama = cleanName(row[1]);
    if (!nama) continue;
    // Lewati baris ringkasan ("JUMLAH TOTAL"). Di Excel sel A:B digabung, jadi nama ikut terbaca.
    if (isSummaryRow(row[0]) || isSummaryRow(nama)) continue;

    const rawNo = Number(row[0]);
    const nomorUrut = Number.isInteger(rawNo) && rawNo > 0 ? rawNo : r - FIRST_DATA_ROW_INDEX + 1;
    if (seen.has(nomorUrut)) throw new Error(`Nomor urut ganda: ${nomorUrut}`);
    seen.add(nomorUrut);
    members.push({ nomorUrut, nama });

    for (let i = 0; i < MONTH_COUNT; i += 1) {
      const ym = months[i];
      if (!ym) continue;
      const amount = toAmount(row[FIRST_MONTH_COL_INDEX + i]);
      if (amount > 0) {
        payments.push({ nomorUrut, year: ym.year, month: ym.month, amount });
        totalAmount += amount;
      }
    }
  }

  return { members, payments, totalAmount };
}

/** Kode transaksi tetap untuk data impor, supaya seed bisa diulang tanpa duplikat. */
export function importTrxCode(nomorUrut: number, year: number, month: number): string {
  const mm = String(month).padStart(2, "0");
  const nn = String(nomorUrut).padStart(3, "0");
  return `IMP-${year}${mm}-${nn}`;
}

function plainValue(value: ExcelJS.CellValue): unknown {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object") {
    const obj = value as unknown as Record<string, unknown>;
    if ("result" in obj) return obj.result;
    if (Array.isArray(obj.richText)) {
      return (obj.richText as { text?: string }[]).map((p) => p.text ?? "").join("");
    }
    if (typeof obj.text === "string") return obj.text;
    return null;
  }
  return value;
}

export async function parseKasWorkbook(buffer: Buffer | Uint8Array): Promise<ImportResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  const sheet = workbook.getWorksheet("Lembar1") ?? workbook.worksheets[0];
  if (!sheet) throw new Error("Sheet tidak ditemukan di berkas xlsx");

  const rows: unknown[][] = [];
  for (let r = 1; r <= sheet.rowCount; r += 1) {
    const row = sheet.getRow(r);
    const cells: unknown[] = [];
    for (let c = 1; c <= SHEET_COLUMNS; c += 1) cells.push(plainValue(row.getCell(c).value));
    rows.push(cells);
  }
  return buildImport(rows);
}
