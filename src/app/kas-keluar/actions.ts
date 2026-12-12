"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "../../db/client";
import { writeAudit } from "../../lib/audit";
import { requireBendahara, type SessionUser } from "../../lib/auth";
import { formatRupiah } from "../../lib/format";
import { validateExpenseInput } from "../../lib/ledger";
import { ForbiddenError } from "../../lib/permissions";
import { loadExpense } from "../../lib/queries";
import { generateExpenseCode } from "../../lib/receipt";
import type { FormState } from "../actions";

async function guard(): Promise<{ session: SessionUser } | { error: string }> {
  try {
    return { session: await requireBendahara() };
  } catch (e) {
    if (e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
}

function readForm(formData: FormData) {
  return validateExpenseInput({
    tanggal: formData.get("tanggal"),
    kategori: formData.get("kategori"),
    keterangan: formData.get("keterangan"),
    nominal: formData.get("nominal"),
  });
}

function refresh() {
  revalidatePath("/riwayat");
  revalidatePath("/audit");
  revalidatePath("/");
}

export async function createExpenseAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("error" in g) return { error: g.error };
  const parsed = readForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  const v = parsed.value;

  const trxCode = generateExpenseCode(new Date());
  const inserted = await getDb()
    .insert(schema.expenses)
    .values({
      expenseDate: v.expenseDate,
      category: v.category,
      description: v.description,
      amount: v.amount,
      trxCode,
      recordedByUserId: g.session.id,
    })
    .returning({ id: schema.expenses.id });

  await writeAudit(g.session, {
    action: "catat_kas_keluar",
    targetTable: "expenses",
    targetId: inserted[0]?.id ?? null,
    summary: `Mencatat kas keluar ${v.category} ${formatRupiah(v.amount)} (${trxCode})`,
  });

  refresh();
  redirect("/riwayat?jenis=keluar");
}

export async function updateExpenseAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("error" in g) return { error: g.error };

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "Data tidak ditemukan" };
  const parsed = readForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  const v = parsed.value;

  const before = await loadExpense(id);
  if (!before) return { error: "Data tidak ditemukan" };

  await getDb()
    .update(schema.expenses)
    .set({ expenseDate: v.expenseDate, category: v.category, description: v.description, amount: v.amount })
    .where(eq(schema.expenses.id, id));

  await writeAudit(g.session, {
    action: "ubah_kas_keluar",
    targetTable: "expenses",
    targetId: id,
    summary: `Mengubah kas keluar ${before.trxCode}: ${before.category} ${formatRupiah(before.amount)} menjadi ${v.category} ${formatRupiah(v.amount)}`,
  });

  refresh();
  redirect("/riwayat?jenis=keluar");
}

export async function deleteExpenseAction(formData: FormData): Promise<void> {
  const g = await guard();
  if ("error" in g) throw new ForbiddenError(403);

  const id = Number(formData.get("expenseId"));
  if (!Number.isInteger(id) || id <= 0) return;
  const before = await loadExpense(id);
  if (!before) return;

  await getDb().delete(schema.expenses).where(eq(schema.expenses.id, id));

  await writeAudit(g.session, {
    action: "hapus_kas_keluar",
    targetTable: "expenses",
    targetId: id,
    summary: `Menghapus kas keluar ${before.trxCode}: ${before.category} ${formatRupiah(before.amount)}`,
  });

  refresh();
  redirect("/riwayat?jenis=keluar");
}
