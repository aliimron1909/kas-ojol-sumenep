import { redirect } from "next/navigation";
import AppShell from "../../../components/AppShell";
import { getStaffSession } from "../../../lib/auth";
import { wibDateString } from "../../../lib/ledger";
import { canMutate } from "../../../lib/permissions";
import ExpenseForm from "../expense-form";

export const dynamic = "force-dynamic";

export default async function NewExpensePage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!canMutate(session.role)) redirect("/riwayat");

  return (
    <AppShell session={session} active="riwayat">
      <div className="mx-auto max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Catat kas keluar</h1>
        <ExpenseForm today={wibDateString(new Date())} />
      </div>
    </AppShell>
  );
}
