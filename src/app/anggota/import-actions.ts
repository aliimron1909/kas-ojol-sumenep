"use server";

import { like, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "../../db/client";
import { writeAudit } from "../../lib/audit";
import { requireDeveloper } from "../../lib/auth";
import { formatRupiah } from "../../lib/format";
import { planMemberSync } from "../../lib/import-plan";
import { importTrxCode, parseKasWorkbook, type ImportResult } from "../../lib/import-xlsx";
import { ForbiddenError } from "../../lib/permissions";
import { loadMembers } from "../../lib/queries";

const MAX_FILE_BYTES = 2 * 1024 * 1024;

export type ImportSummary = {
  members: number;
  payments: number;
  total: number;
  newMembers: number;
  renamed: number;
  unchanged: number;
  missingFromFile: number;
  currentImportedPayments: number;
  currentImportedTotal: number;
  sample: string[];
};
export type ImportPreviewResult = { ok: true; summary: ImportSummary } | { ok: false; error: string };
export type ImportApplyResult = { ok: true; message: string } | { ok: false; error: string };

async function readWorkbook(formData: FormData): Promise<{ ok: true; data: ImportResult } | { ok: false; error: string }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Pilih berkas Excel (.xlsx) dulu" };
  if (!file.name.toLowerCase().endsWith(".xlsx")) return { ok: false, error: "Berkas harus berformat .xlsx" };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "Ukuran berkas terlalu besar (maksimal 2 MB)" };
  try {
    const data = await parseKasWorkbook(Buffer.from(await file.arrayBuffer()));
    if (data.members.length === 0) return { ok: false, error: "Tidak ada anggota yang terbaca di berkas ini" };
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Berkas tidak bisa dibaca. Pastikan ini berkas Excel Kas Ojol yang utuh" };
  }
}

async function currentImported(): Promise<{ count: number; total: number }> {
  const [row] = await getDb()
    .select({
      count: sql<number>`count(*)::int`,
      total: sql<number>`coalesce(sum(${schema.monthlyPayments.amount}), 0)::int`,
    })
    .from(schema.monthlyPayments)
    .where(like(schema.monthlyPayments.trxCode, "IMP-%"));
  return { count: Number(row?.count ?? 0), total: Number(row?.total ?? 0) };
}

async function guard(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireDeveloper();
    return { ok: true };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Hanya akun developer yang boleh mengimpor Excel" };
    throw e;
  }
}

/** Langkah 1: baca berkas dan tampilkan ringkasan. Tidak mengubah database. */
export async function previewImportAction(formData: FormData): Promise<ImportPreviewResult> {
  const g = await guard();
  if (!g.ok) return g;
  const parsed = await readWorkbook(formData);
  if (!parsed.ok) return parsed;

  const plan = planMemberSync(await loadMembers(), parsed.data.members);
  const current = await currentImported();
  return {
    ok: true,
    summary: {
      members: parsed.data.members.length,
      payments: parsed.data.payments.length,
      total: parsed.data.totalAmount,
      newMembers: plan.toInsert.length,
      renamed: plan.toRename.length,
      unchanged: plan.unchanged,
      missingFromFile: plan.missingFromFile,
      currentImportedPayments: current.count,
      currentImportedTotal: current.total,
      sample: [
        ...plan.toInsert.slice(0, 3).map((m) => `Baru: ${m.nomorUrut}. ${m.nama}`),
        ...plan.toRename.slice(0, 3).map((m) => `Ganti nama: ${m.from} menjadi ${m.nama}`),
      ],
    },
  };
}

/**
 * Langkah 2: sinkronkan ke berkas. Anggota baru ditambah dan nama yang berbeda diperbarui (platform dan
 * nomor WhatsApp tidak disentuh). Iuran hasil impor lama (kode IMP-...) diganti seluruhnya dengan isi berkas.
 * Iuran yang dicatat manual lewat aplikasi (kode TRX-...) tidak diubah.
 */
export async function applyImportAction(formData: FormData): Promise<ImportApplyResult> {
  let session;
  try {
    session = await requireDeveloper();
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Hanya akun developer yang boleh mengimpor Excel" };
    throw e;
  }
  const parsed = await readWorkbook(formData);
  if (!parsed.ok) return parsed;
  const data = parsed.data;

  const db = getDb();
  const plan = planMemberSync(await loadMembers(), data.members);

  if (plan.toInsert.length) {
    await db
      .insert(schema.members)
      .values(plan.toInsert.map((m) => ({ nomorUrut: m.nomorUrut, nama: m.nama, platform: "lainnya" as const })))
      .onConflictDoNothing();
  }
  for (const r of plan.toRename) {
    await db.update(schema.members).set({ nama: r.nama }).where(sql`${schema.members.id} = ${r.id}`);
  }

  const stored = await loadMembers();
  const idByNomor = new Map(stored.map((m) => [m.nomorUrut, m.id]));
  const rows = data.payments.map((p) => {
    const memberId = idByNomor.get(p.nomorUrut);
    if (memberId === undefined) throw new Error(`Anggota nomor ${p.nomorUrut} tidak ditemukan`);
    return {
      memberId,
      year: p.year,
      month: p.month,
      amount: p.amount,
      trxCode: importTrxCode(p.nomorUrut, p.year, p.month),
      notes: "Impor data awal",
      paidAt: new Date(Date.UTC(p.year, p.month - 1, 1)),
    };
  });

  // Hapus iuran impor lama lalu tulis ulang dalam satu transaksi: kalau gagal, data lama tetap utuh.
  const del = db.delete(schema.monthlyPayments).where(like(schema.monthlyPayments.trxCode, "IMP-%"));
  const inserts = [];
  for (let i = 0; i < rows.length; i += 200) {
    inserts.push(
      db
        .insert(schema.monthlyPayments)
        .values(rows.slice(i, i + 200))
        .onConflictDoNothing()
        .returning({ id: schema.monthlyPayments.id }),
    );
  }
  const results = (await db.batch([del, ...inserts] as unknown as Parameters<typeof db.batch>[0])) as unknown as unknown[];
  const written = results.slice(1).reduce<number>((sum, r) => sum + (Array.isArray(r) ? r.length : 0), 0);
  const skipped = rows.length - written;

  await writeAudit(session, {
    action: "impor_excel",
    targetTable: "monthly_payments",
    targetId: null,
    summary: `Impor Excel: ${plan.toInsert.length} anggota baru, ${plan.toRename.length} nama diperbarui, ${written} iuran ditulis (${formatRupiah(data.totalAmount)} di berkas)`,
  });

  revalidatePath("/anggota");
  revalidatePath("/riwayat");
  revalidatePath("/audit");
  revalidatePath("/");

  return {
    ok: true,
    message: `Impor selesai: ${plan.toInsert.length} anggota baru, ${plan.toRename.length} nama diperbarui, ${written} iuran ditulis${
      skipped > 0 ? ` (${skipped} dilewati karena sudah dicatat manual)` : ""
    }. Total iuran di berkas ${formatRupiah(data.totalAmount)}.`,
  };
}
