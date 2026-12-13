import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ThemeToggle from "../../../components/ThemeToggle";
import TrendChart from "../../../components/TrendChart";
import { formatRupiah } from "../../../lib/format";
import { MONTH_NAMES, buildMatrix, computeDashboard, jakartaYearMonth } from "../../../lib/kas";
import { formatShortDate } from "../../../lib/ledger";
import {
  PUBLIC_TOKEN_KEY,
  getSetting,
  loadExpenses,
  loadMembers,
  loadPayments,
  loadRecentExpenses,
  loadTotals,
} from "../../../lib/queries";
import { buildArrearsList, isValidTokenShape, tokensEqual, totalOwed } from "../../../lib/transparency";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kas Terbuka - Kas Ojol Sumenep",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs opacity-70">{label}</p>
      <p className="mt-1 text-lg font-bold">{value}</p>
      {hint ? <p className="mt-0.5 text-xs opacity-60">{hint}</p> : null}
    </div>
  );
}

export default async function KasTerbukaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidTokenShape(token)) notFound();
  const stored = await getSetting(PUBLIC_TOKEN_KEY);
  if (!tokensEqual(token, stored)) notFound();

  const now = jakartaYearMonth(new Date());
  const [members, payments, expenses, totals, recent] = await Promise.all([
    loadMembers(),
    loadPayments(now.year),
    loadExpenses(now.year),
    loadTotals(),
    loadRecentExpenses(30),
  ]);
  const d = computeDashboard({
    members,
    payments,
    expenses,
    totalIncome: totals.income,
    totalExpense: totals.expense,
    now,
  });
  const arrears = buildArrearsList(buildMatrix(members, payments, now.year, now));

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 rounded-xl shadow-sm" />
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Kas Terbuka</h1>
            <p className="text-xs opacity-60">Kas Ojol Sumenep · hanya lihat</p>
          </div>
        </div>
        <ThemeToggle compact />
      </header>

      <section className="card p-5">
        <p className="text-sm opacity-70">Saldo kas saat ini</p>
        <p className="mt-1 text-3xl font-bold">{formatRupiah(d.saldo)}</p>
        <p className="mt-1 text-xs opacity-60">
          Pemasukan iuran dikurangi seluruh kas keluar. Per {formatShortDate(new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10))}.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Stat label="Total pemasukan iuran" value={formatRupiah(d.totalIncome)} />
        <Stat label="Total kas keluar" value={formatRupiah(d.totalExpense)} />
        <Stat label={`Pemasukan ${MONTH_NAMES[now.month - 1]}`} value={formatRupiah(d.incomeThisMonth)} />
        <Stat
          label="Lunas bulan ini"
          value={`${d.lunasThisMonth} dari ${d.activeCount}`}
          hint={`${d.menunggakThisMonth} anggota belum bayar`}
        />
      </section>

      <section className="card p-4">
        <h2 className="mb-2 text-sm font-semibold">Tren bulanan {now.year}</h2>
        <TrendChart data={d.trend} />
      </section>

      <section className="card p-4">
        <h2 className="text-sm font-semibold">Penggunaan kas (kas keluar)</h2>
        {recent.length === 0 ? (
          <p className="mt-2 text-sm opacity-70">Belum ada kas keluar.</p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y" style={{ borderColor: "var(--border)" }}>
            {recent.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{e.category}</p>
                  <p className="text-xs opacity-60">
                    {formatShortDate(e.expenseDate)}
                    {e.description ? ` · ${e.description}` : ""}
                  </p>
                </div>
                <p className="shrink-0 font-semibold" style={{ color: "var(--warn)" }}>
                  -{formatRupiah(e.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4">
        <h2 className="text-sm font-semibold">Iuran belum dibayar ({MONTH_NAMES[0]} - {MONTH_NAMES[now.month - 1]} {now.year})</h2>
        {arrears.length === 0 ? (
          <p className="mt-2 text-sm opacity-70">Semua anggota aktif sudah lunas.</p>
        ) : (
          <>
            <p className="mt-1 text-xs opacity-60">
              {arrears.length} anggota · total sekitar {formatRupiah(totalOwed(arrears))}
            </p>
            <ul className="mt-2 flex flex-col divide-y" style={{ borderColor: "var(--border)" }}>
              {arrears.map((r) => (
                <li key={r.nomorUrut} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {r.nomorUrut}. {r.nama}
                  </span>
                  <span className="badge badge-warn shrink-0">
                    {r.months} bln · {formatRupiah(r.owed)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <Link href={`/terbuka/${token}/usulan`} className="btn-ghost self-center">
        Usulkan ganti nama atau nomor WhatsApp
      </Link>

      <p className="pb-4 text-center text-xs opacity-50">
        Halaman ini hanya untuk anggota Kas Ojol Sumenep. Jangan sebarkan tautannya ke luar komunitas.
      </p>
    </main>
  );
}
