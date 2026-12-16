import { DEFAULT_MONTHLY_AMOUNT, PLATFORMS, type Platform } from "./constants";
import { normalizeWhatsapp } from "./format";

export type MemberRow = {
  id: number;
  nomorUrut: number;
  nama: string;
  whatsappNumber: string | null;
  platform: Platform;
  isActive: boolean;
  /** Bulan mulai wajib iuran; kosong = dihitung sejak Januari. */
  mulai?: YearMonth;
};
export type PaymentRow = { memberId: number; year: number; month: number; amount: number };
export type ExpenseRow = { expenseDate: string; amount: number };
export type YearMonth = { year: number; month: number };

export const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const;
export const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const;

export const PLATFORM_LABEL: Record<Platform, string> = {
  gojek: "Gojek",
  grab: "Grab",
  shopeefood: "ShopeeFood",
  lainnya: "Lainnya",
};

/** Tahun dan bulan sekarang menurut waktu Sumenep (WIB, UTC+7). */
export function jakartaYearMonth(now: Date): YearMonth {
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  return { year: wib.getUTCFullYear(), month: wib.getUTCMonth() + 1 };
}

/** 5000 -> "5rb", 2500 -> "2,5rb", 500 -> "500". */
export function shortAmount(value: number): string {
  if (value >= 1000) return `${String(value / 1000).replace(".", ",")}rb`;
  return String(value);
}

/**
 * Bulan mulai wajib iuran: yang lebih awal antara bulan iuran pertama yang tercatat
 * dan bulan anggota dimasukkan ke aplikasi (WIB).
 */
export function memberStart(createdAt: Date, firstPaid: YearMonth | null): YearMonth {
  const added = jakartaYearMonth(createdAt);
  if (!firstPaid) return added;
  return firstPaid.year * 12 + firstPaid.month < added.year * 12 + added.month ? firstPaid : added;
}

/** Bulan pertama yang dihitung pada tahun itu (13 = belum menjadi anggota sepanjang tahun). */
export function firstDueMonth(year: number, start?: YearMonth): number {
  if (!start || year > start.year) return 1;
  return year < start.year ? 13 : start.month;
}

/** Jumlah bulan yang belum dibayar dari bulan mulai iuran sampai bulan berjalan pada tahun itu. */
export function countArrears(paid: boolean[], year: number, now: YearMonth, start?: YearMonth): number {
  const upTo = year < now.year ? 12 : year > now.year ? 0 : now.month;
  let count = 0;
  for (let m = firstDueMonth(year, start); m <= upTo; m += 1) if (!paid[m - 1]) count += 1;
  return count;
}

export type MatrixRow = MemberRow & {
  months: (number | null)[];
  total: number;
  paidCount: number;
  arrears: number;
};

export function buildMatrix(
  members: MemberRow[],
  payments: PaymentRow[],
  year: number,
  now: YearMonth,
): MatrixRow[] {
  const byMember = new Map<number, (number | null)[]>();
  for (const p of payments) {
    if (p.year !== year || p.month < 1 || p.month > 12) continue;
    const months = byMember.get(p.memberId) ?? (Array(12).fill(null) as (number | null)[]);
    months[p.month - 1] = (months[p.month - 1] ?? 0) + p.amount;
    byMember.set(p.memberId, months);
  }

  return [...members]
    .sort((a, b) => a.nomorUrut - b.nomorUrut)
    .map((m) => {
      const months = byMember.get(m.id) ?? (Array(12).fill(null) as (number | null)[]);
      const total = months.reduce<number>((sum, v) => sum + (v ?? 0), 0);
      const paidCount = months.filter((v) => v !== null).length;
      const arrears = m.isActive ? countArrears(months.map((v) => v !== null), year, now, m.mulai) : 0;
      return { ...m, months, total, paidCount, arrears };
    });
}

export type StatusFilter = "semua" | "lunas" | "menunggak" | "nonaktif";
export type MemberFilter = { q?: string; status?: StatusFilter; platform?: Platform | "semua" };

export function parseStatus(value: unknown): StatusFilter {
  return value === "lunas" || value === "menunggak" || value === "nonaktif" ? value : "semua";
}

export function parsePlatform(value: unknown): Platform | "semua" {
  return (PLATFORMS as readonly string[]).includes(String(value)) ? (value as Platform) : "semua";
}

export function filterMatrix(rows: MatrixRow[], filter: MemberFilter): MatrixRow[] {
  const q = (filter.q ?? "").trim().toLowerCase();
  return rows.filter((r) => {
    if (q && !r.nama.toLowerCase().includes(q)) return false;
    if (filter.platform && filter.platform !== "semua" && r.platform !== filter.platform) return false;
    switch (filter.status) {
      case "lunas":
        return r.isActive && r.arrears === 0;
      case "menunggak":
        return r.isActive && r.arrears > 0;
      case "nonaktif":
        return !r.isActive;
      default:
        return true;
    }
  });
}

export type TrendPoint = { month: number; income: number; expense: number };
export type Dashboard = {
  saldo: number;
  totalIncome: number;
  totalExpense: number;
  incomeThisMonth: number;
  activeCount: number;
  lunasThisMonth: number;
  menunggakThisMonth: number;
  trend: TrendPoint[];
};

/** Pemasukan dan kas keluar per bulan (Jan-Des) untuk satu tahun. */
export function computeTrend(payments: PaymentRow[], expenses: ExpenseRow[], year: number): TrendPoint[] {
  const trend: TrendPoint[] = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, income: 0, expense: 0 }));
  for (const p of payments) {
    if (p.year === year && p.month >= 1 && p.month <= 12) trend[p.month - 1].income += p.amount;
  }
  for (const e of expenses) {
    const m = /^(\d{4})-(\d{2})/.exec(e.expenseDate);
    if (m && Number(m[1]) === year && Number(m[2]) >= 1 && Number(m[2]) <= 12) trend[Number(m[2]) - 1].expense += e.amount;
  }
  return trend;
}

/**
 * Saldo = seluruh pemasukan iuran dikurangi seluruh kas keluar. Data awal (Rp 1.930.000)
 * sudah termasuk di dalam pemasukan hasil impor, jadi tidak ditambahkan lagi.
 */
export function computeDashboard(input: {
  members: MemberRow[];
  payments: PaymentRow[]; // pembayaran tahun berjalan
  expenses: ExpenseRow[]; // kas keluar tahun berjalan
  totalIncome: number;
  totalExpense: number;
  now: YearMonth;
}): Dashboard {
  const { members, payments, expenses, totalIncome, totalExpense, now } = input;

  const trend = computeTrend(payments, expenses, now.year);

  const activeIds = new Set(members.filter((m) => m.isActive).map((m) => m.id));
  const paidThisMonth = new Set(
    payments.filter((p) => p.year === now.year && p.month === now.month && activeIds.has(p.memberId)).map((p) => p.memberId),
  );

  return {
    saldo: totalIncome - totalExpense,
    totalIncome,
    totalExpense,
    incomeThisMonth: trend[now.month - 1]?.income ?? 0,
    activeCount: activeIds.size,
    lunasThisMonth: paidThisMonth.size,
    menunggakThisMonth: activeIds.size - paidThisMonth.size,
    trend,
  };
}

export function nextNomorUrut(existing: number[]): number {
  return existing.length ? Math.max(...existing) + 1 : 1;
}

export type MemberInput = { nama: string; whatsappNumber: string | null; platform: Platform };

export function validateMemberInput(raw: {
  nama: unknown;
  whatsapp: unknown;
  platform: unknown;
}): { ok: true; value: MemberInput } | { ok: false; error: string } {
  const nama = String(raw.nama ?? "").replace(/\s+/g, " ").trim();
  if (nama.length < 2 || nama.length > 60) return { ok: false, error: "Nama harus 2 sampai 60 karakter" };

  const platform = String(raw.platform ?? "");
  if (!(PLATFORMS as readonly string[]).includes(platform)) return { ok: false, error: "Pilih platform yang tersedia" };

  const wa = String(raw.whatsapp ?? "").trim();
  let whatsappNumber: string | null = null;
  if (wa) {
    whatsappNumber = normalizeWhatsapp(wa);
    if (!whatsappNumber) return { ok: false, error: "Nomor WhatsApp tidak valid" };
  }
  return { ok: true, value: { nama, whatsappNumber, platform: platform as Platform } };
}

export { DEFAULT_MONTHLY_AMOUNT };
