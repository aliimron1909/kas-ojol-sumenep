import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "../../../db/client";
import { writeAudit } from "../../../lib/audit";
import { getSession } from "../../../lib/auth";
import { buildBackupWorkbook } from "../../../lib/backup-xlsx";
import { canMutate } from "../../../lib/permissions";

export const dynamic = "force-dynamic";

/** Cadangan seluruh data kas dalam satu berkas Excel. Hanya bendahara dan developer. */
export async function GET(): Promise<Response> {
  const session = await getSession();
  if (!session) return Response.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  if (!canMutate(session.role)) return Response.json({ error: "Hanya bendahara dan developer yang boleh membuat cadangan" }, { status: 403 });

  const db = getDb();
  const [members, payments, expenses] = await Promise.all([
    db
      .select({
        nomorUrut: schema.members.nomorUrut,
        nama: schema.members.nama,
        whatsappNumber: schema.members.whatsappNumber,
        platform: schema.members.platform,
        isActive: schema.members.isActive,
      })
      .from(schema.members)
      .orderBy(asc(schema.members.nomorUrut)),
    db
      .select({
        nomorUrut: schema.members.nomorUrut,
        nama: schema.members.nama,
        year: schema.monthlyPayments.year,
        month: schema.monthlyPayments.month,
        amount: schema.monthlyPayments.amount,
        trxCode: schema.monthlyPayments.trxCode,
        notes: schema.monthlyPayments.notes,
        paidAt: schema.monthlyPayments.paidAt,
      })
      .from(schema.monthlyPayments)
      .innerJoin(schema.members, eq(schema.monthlyPayments.memberId, schema.members.id))
      .orderBy(asc(schema.monthlyPayments.paidAt), asc(schema.monthlyPayments.id)),
    db
      .select({
        expenseDate: schema.expenses.expenseDate,
        category: schema.expenses.category,
        description: schema.expenses.description,
        amount: schema.expenses.amount,
        trxCode: schema.expenses.trxCode,
      })
      .from(schema.expenses)
      .orderBy(asc(schema.expenses.expenseDate), asc(schema.expenses.id)),
  ]);

  const now = new Date();
  const body = await buildBackupWorkbook({ members, payments, expenses, generatedAt: now });
  await writeAudit(session, {
    action: "cadangan_data",
    targetTable: "semua",
    targetId: null,
    summary: `Mengunduh cadangan data (${members.length} anggota, ${payments.length} iuran, ${expenses.length} kas keluar)`,
  });
  const tag = new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="cadangan-kas-ojol-sumenep-${tag}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
