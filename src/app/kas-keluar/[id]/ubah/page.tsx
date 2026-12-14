import { notFound, redirect } from "next/navigation";
import AppShell from "../../../../components/AppShell";
import { getStaffSession } from "../../../../lib/auth";
import { wibDateString } from "../../../../lib/ledger";
import { canMutate } from "../../../../lib/permissions";
import { loadExpense } from "../../../../lib/queries";
import ExpenseForm from "../../expense-form";

export const dynamic = "force-dynamic";

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!canMutate(session.role)) redirect("/riwayat");

  const expenseId = Number((await params).id);
  if (!Number.isInteger(expenseId) || expenseId <= 0) notFound();
  const expense = await loadExpense(expenseId);
  if (!expense) notFound();

  return (
    <AppShell session={session} active="riwayat">
      <div className="mx-auto max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Ubah kas keluar</h1>
        <ExpenseForm expense={expense} today={wibDateString(new Date())} />
      </div>
    </AppShell>
  );
}
