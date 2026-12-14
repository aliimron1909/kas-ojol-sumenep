import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell from "../../components/AppShell";
import ReportShare from "../../components/ReportShare";
import { getStaffSession } from "../../lib/auth";
import { buildMatrix, jakartaYearMonth, type MemberRow } from "../../lib/kas";
import { buildLedger } from "../../lib/ledger";
import { buildMonthlyReport, parseMonthParam } from "../../lib/monthly-report";
import { loadLedgerSources, loadMembers, loadPayments } from "../../lib/queries";

export const dynamic = "force-dynamic";

export default async function LaporanPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const session = await getStaffSession();
  if (!session) redirect("/login");

  const now = jakartaYearMonth(new Date());
  const picked = parseMonthParam((await searchParams).bulan) ?? now;
  const [members, payments, sources] = await Promise.all([
    loadMembers() as Promise<MemberRow[]>,
    loadPayments(picked.year),
    loadLedgerSources(),
  ]);
  const report = buildMonthlyReport({
    year: picked.year,
    month: picked.month,
    ledger: buildLedger(sources.payments, sources.expenses),
    matrix: buildMatrix(members, payments, picked.year, picked),
  });
  const value = `${picked.year}-${String(picked.month).padStart(2, "0")}`;

  return (
    <AppShell session={session} active="riwayat">
      <div className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <h1 className="text-xl font-bold">Laporan bulanan</h1>
          <Link href="/riwayat" className="btn-ghost">
            Riwayat
          </Link>
        </div>

        <form method="get" className="card flex items-center gap-3 p-4">
          <input type="month" name="bulan" defaultValue={value} className="field flex-1" aria-label="Bulan laporan" />
          <button type="submit" className="btn-small">
            Tampilkan
          </button>
        </form>

        <p className="text-sm opacity-70">
          Siap dikirim ke grup WhatsApp: berisi saldo, kas keluar, dan daftar anggota yang belum membayar iuran.
        </p>
        <ReportShare text={report.text} />
      </div>
    </AppShell>
  );
}
