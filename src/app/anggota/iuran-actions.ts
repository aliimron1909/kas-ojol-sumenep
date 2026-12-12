"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "../../db/client";
import { writeAudit } from "../../lib/audit";
import { requireBendahara, type SessionUser } from "../../lib/auth";
import { formatRupiah } from "../../lib/format";
import { MONTH_NAMES } from "../../lib/kas";
import { wibDateString } from "../../lib/ledger";
import { ForbiddenError } from "../../lib/permissions";
import { loadMember, loadMemberPayments, loadPayment } from "../../lib/queries";
import { generateTrxCode, monthsLabel, rowTrxCode, validatePaymentInput } from "../../lib/receipt";
import type { FormState } from "../actions";

async function guard(): Promise<{ session: SessionUser } | { error: string }> {
  try {
    return { session: await requireBendahara() };
  } catch (e) {
    if (e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
}

export async function recordPaymentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("error" in g) return { error: g.error };

  const parsed = validatePaymentInput({
    memberId: formData.get("memberId"),
    year: formData.get("year"),
    months: formData.getAll("bulan"),
    amount: formData.get("nominal"),
    notes: formData.get("catatan"),
    paidDate: formData.get("tanggal"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { memberId, year, months, amount, notes, paidDate } = parsed.value;

  const member = await loadMember(memberId);
  if (!member || !member.isActive) return { error: "Anggota tidak ditemukan atau sudah nonaktif" };

  const existing = await loadMemberPayments(memberId, year);
  const already = months.filter((m) => existing.some((e) => e.month === m));
  if (already.length) {
    return { error: `Sudah tercatat lunas: ${already.map((m) => MONTH_NAMES[m - 1]).join(", ")}. Muat ulang halaman.` };
  }

  const now = new Date();
  // Tanggal bayar yang dipilih (bukan hari ini) dicatat pukul 12.00 WIB agar tidak bergeser hari.
  const paidAt = paidDate && paidDate !== wibDateString(now) ? new Date(`${paidDate}T12:00:00+07:00`) : now;
  const base = generateTrxCode(now);
  const rows = months.map((month, i) => ({
    memberId,
    year,
    month,
    amount,
    trxCode: rowTrxCode(base, i, months.length),
    notes,
    paidAt,
    recordedByUserId: g.session.id,
  }));

  const inserted = await getDb()
    .insert(schema.monthlyPayments)
    .values(rows)
    .onConflictDoNothing()
    .returning({ id: schema.monthlyPayments.id });
  if (inserted.length !== rows.length) {
    return { error: "Sebagian iuran gagal disimpan karena sudah tercatat. Muat ulang halaman lalu cek riwayat." };
  }

  await writeAudit(g.session, {
    action: "catat_iuran",
    targetTable: "monthly_payments",
    targetId: base,
    summary: `Mencatat iuran ${member.nama} ${monthsLabel(year, months)} ${formatRupiah(amount * months.length)} (${base})`,
  });

  revalidatePath("/anggota");
  revalidatePath("/riwayat");
  revalidatePath("/");
  redirect(`/anggota/${memberId}/bukti?trx=${base}`);
}

export async function deletePaymentAction(formData: FormData): Promise<void> {
  const g = await guard();
  if ("error" in g) throw new ForbiddenError(403);

  const id = Number(formData.get("paymentId"));
  if (!Number.isInteger(id) || id <= 0) return;
  const payment = await loadPayment(id);
  if (!payment) return;
  const member = await loadMember(payment.memberId);

  await getDb()
    .delete(schema.monthlyPayments)
    .where(and(eq(schema.monthlyPayments.id, id), eq(schema.monthlyPayments.memberId, payment.memberId)));

  await writeAudit(g.session, {
    action: "hapus_iuran",
    targetTable: "monthly_payments",
    targetId: payment.trxCode,
    summary: `Menghapus iuran ${member?.nama ?? `anggota ${payment.memberId}`} ${MONTH_NAMES[payment.month - 1]} ${payment.year} ${formatRupiah(payment.amount)} (${payment.trxCode})`,
  });

  revalidatePath("/anggota");
  revalidatePath("/");
  redirect(`/anggota/${payment.memberId}/iuran?tahun=${payment.year}`);
}
