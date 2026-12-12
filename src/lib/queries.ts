import { asc, gte, lte, and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import type { ExpenseRow, MemberRow, PaymentRow } from "./kas";

export async function loadMembers(): Promise<MemberRow[]> {
  return getDb()
    .select({
      id: schema.members.id,
      nomorUrut: schema.members.nomorUrut,
      nama: schema.members.nama,
      whatsappNumber: schema.members.whatsappNumber,
      platform: schema.members.platform,
      isActive: schema.members.isActive,
    })
    .from(schema.members)
    .orderBy(asc(schema.members.nomorUrut));
}

export async function loadMember(id: number): Promise<MemberRow | null> {
  const rows = await getDb()
    .select({
      id: schema.members.id,
      nomorUrut: schema.members.nomorUrut,
      nama: schema.members.nama,
      whatsappNumber: schema.members.whatsappNumber,
      platform: schema.members.platform,
      isActive: schema.members.isActive,
    })
    .from(schema.members)
    .where(eq(schema.members.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function loadPayments(year: number): Promise<PaymentRow[]> {
  return getDb()
    .select({
      memberId: schema.monthlyPayments.memberId,
      year: schema.monthlyPayments.year,
      month: schema.monthlyPayments.month,
      amount: schema.monthlyPayments.amount,
    })
    .from(schema.monthlyPayments)
    .where(eq(schema.monthlyPayments.year, year));
}

export async function loadExpenses(year: number): Promise<ExpenseRow[]> {
  return getDb()
    .select({ expenseDate: schema.expenses.expenseDate, amount: schema.expenses.amount })
    .from(schema.expenses)
    .where(and(gte(schema.expenses.expenseDate, `${year}-01-01`), lte(schema.expenses.expenseDate, `${year}-12-31`)));
}

export async function loadTotals(): Promise<{ income: number; expense: number }> {
  const db = getDb();
  const [income] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.monthlyPayments.amount}), 0)::int` })
    .from(schema.monthlyPayments);
  const [expense] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.expenses.amount}), 0)::int` })
    .from(schema.expenses);
  return { income: Number(income?.total ?? 0), expense: Number(expense?.total ?? 0) };
}

export async function loadYears(): Promise<number[]> {
  const rows = await getDb()
    .selectDistinct({ year: schema.monthlyPayments.year })
    .from(schema.monthlyPayments)
    .orderBy(asc(schema.monthlyPayments.year));
  return rows.map((r) => r.year);
}
