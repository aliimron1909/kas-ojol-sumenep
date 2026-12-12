import { redirect } from "next/navigation";
import AppShell from "../components/AppShell";
import QuickAdd from "../components/QuickAdd";
import TrendChart from "../components/TrendChart";
import { getSession } from "../lib/auth";
import { formatRupiah } from "../lib/format";
import { MONTH_NAMES, computeDashboard, jakartaYearMonth } from "../lib/kas";
import { canMutate } from "../lib/permissions";
import { loadExpenses, loadMembers, loadPayments, loadTotals } from "../lib/queries";

export const dynamic = "force-dynamic";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs opacity-70">{label}</p>
      <p className="mt-1 text-lg font-bold">{value}</p>
      {hint ? <p className="mt-0.5 text-xs opacity-60">{hint}</p> : null}
    </div>
  );
}

export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");

  const now = jakartaYearMonth(new Date());
  const [members, payments, expenses, totals] = await Promise.all([
    loadMembers(),
    loadPayments(now.year),
    loadExpenses(now.year),
    loadTotals(),
  ]);
  const d = computeDashboard({
    members,
    payments,
    expenses,
    totalIncome: totals.income,
    totalExpense: totals.expense,
    now,
  });

  return (
    <AppShell session={session} active="dashboard">
      <div className="flex flex-col gap-4">
        <section className="card p-5">
          <p className="text-sm opacity-70">Saldo Kas Bersih</p>
          <p className="mt-1 text-3xl font-bold">{formatRupiah(d.saldo)}</p>
          <p className="mt-1 text-xs opacity-60">
            {canMutate(session.role) ? "Anda dapat mencatat dan mengubah data kas." : "Akses hanya lihat."}
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Total Pemasukan Iuran" value={formatRupiah(d.totalIncome)} />
          <Stat label="Total Kas Keluar" value={formatRupiah(d.totalExpense)} />
          <Stat label={`Pemasukan ${MONTH_NAMES[now.month - 1]}`} value={formatRupiah(d.incomeThisMonth)} />
          <Stat
            label="Lunas bulan ini"
            value={`${d.lunasThisMonth} dari ${d.activeCount}`}
            hint={`${d.menunggakThisMonth} anggota belum bayar`}
          />
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Tren bulanan {now.year}</h2>
            <p className="flex items-center gap-3 text-xs opacity-80">
              <span className="flex items-center gap-1">
                <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--accent)" }} /> Masuk
              </span>
              <span className="flex items-center gap-1">
                <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--warn)" }} /> Keluar
              </span>
            </p>
          </div>
          <TrendChart data={d.trend} />
        </section>
      </div>
      {canMutate(session.role) ? <QuickAdd /> : null}
    </AppShell>
  );
}
