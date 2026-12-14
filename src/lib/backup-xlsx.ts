import ExcelJS from "exceljs";
import { MONTH_NAMES, PLATFORM_LABEL } from "./kas";
import type { Platform } from "./constants";

export type BackupMember = { nomorUrut: number; nama: string; whatsappNumber: string | null; platform: Platform; isActive: boolean };
export type BackupPayment = {
  nomorUrut: number;
  nama: string;
  year: number;
  month: number;
  amount: number;
  trxCode: string;
  notes: string | null;
  paidAt: Date;
};
export type BackupExpense = { expenseDate: string; category: string; description: string | null; amount: number; trxCode: string };

function wibText(date: Date): string {
  return new Date(date.getTime() + 7 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 16) + " WIB";
}

/** Buku Excel berisi seluruh data kas: ringkasan, anggota, iuran, dan kas keluar. */
export async function buildBackupWorkbook(input: {
  members: BackupMember[];
  payments: BackupPayment[];
  expenses: BackupExpense[];
  generatedAt: Date;
}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Kas Ojol Sumenep";
  wb.created = input.generatedAt;

  const totalIncome = input.payments.reduce((s, p) => s + p.amount, 0);
  const totalExpense = input.expenses.reduce((s, e) => s + e.amount, 0);

  const sum = wb.addWorksheet("Ringkasan");
  sum.columns = [{ width: 28 }, { width: 28 }];
  sum.addRows([
    ["Cadangan data Kas Ojol Sumenep", ""],
    ["Dibuat", wibText(input.generatedAt)],
    ["Jumlah anggota", input.members.length],
    ["Jumlah transaksi iuran", input.payments.length],
    ["Jumlah kas keluar", input.expenses.length],
    ["Total iuran masuk (Rp)", totalIncome],
    ["Total kas keluar (Rp)", totalExpense],
    ["Saldo kas (Rp)", totalIncome - totalExpense],
  ]);
  sum.getRow(1).font = { bold: true };
  for (const r of [6, 7, 8]) sum.getCell(`B${r}`).numFmt = "#,##0";

  const mem = wb.addWorksheet("Anggota");
  mem.columns = [
    { header: "No", key: "no", width: 6 },
    { header: "Nama", key: "nama", width: 32 },
    { header: "WhatsApp", key: "wa", width: 18 },
    { header: "Platform", key: "platform", width: 14 },
    { header: "Aktif", key: "aktif", width: 8 },
  ];
  for (const m of input.members) {
    mem.addRow({ no: m.nomorUrut, nama: m.nama, wa: m.whatsappNumber ?? "", platform: PLATFORM_LABEL[m.platform], aktif: m.isActive ? "Ya" : "Tidak" });
  }

  const pay = wb.addWorksheet("Iuran");
  pay.columns = [
    { header: "Tanggal bayar", key: "tgl", width: 22 },
    { header: "Kode transaksi", key: "kode", width: 26 },
    { header: "No", key: "no", width: 6 },
    { header: "Nama", key: "nama", width: 32 },
    { header: "Tahun", key: "tahun", width: 8 },
    { header: "Bulan", key: "bulan", width: 12 },
    { header: "Nominal (Rp)", key: "nominal", width: 14, style: { numFmt: "#,##0" } },
    { header: "Catatan", key: "catatan", width: 30 },
  ];
  for (const p of input.payments) {
    pay.addRow({
      tgl: wibText(p.paidAt),
      kode: p.trxCode,
      no: p.nomorUrut,
      nama: p.nama,
      tahun: p.year,
      bulan: MONTH_NAMES[p.month - 1] ?? p.month,
      nominal: p.amount,
      catatan: p.notes ?? "",
    });
  }

  const exp = wb.addWorksheet("Kas keluar");
  exp.columns = [
    { header: "Tanggal", key: "tgl", width: 14 },
    { header: "Kode transaksi", key: "kode", width: 26 },
    { header: "Kategori", key: "kategori", width: 20 },
    { header: "Keterangan", key: "ket", width: 40 },
    { header: "Nominal (Rp)", key: "nominal", width: 14, style: { numFmt: "#,##0" } },
  ];
  for (const e of input.expenses) {
    exp.addRow({ tgl: e.expenseDate, kode: e.trxCode, kategori: e.category, ket: e.description ?? "", nominal: e.amount });
  }

  for (const ws of [mem, pay, exp]) ws.getRow(1).font = { bold: true };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
