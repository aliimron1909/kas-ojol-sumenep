import Link from "next/link";
import { logoutAction } from "../app/actions";
import type { SessionUser } from "../lib/auth";
import { APP_NAME } from "../lib/constants";
import ThemeToggle from "./ThemeToggle";
import UpdateBanner from "./UpdateBanner";

const ROLE_LABEL = { bendahara: "Bendahara", ketua: "Ketua", pengawas: "Pengawas", developer: "Developer" } as const;
const NAV = [
  { key: "dashboard", href: "/", label: "Dashboard" },
  { key: "anggota", href: "/anggota", label: "Anggota" },
  { key: "riwayat", href: "/riwayat", label: "Riwayat" },
  { key: "audit", href: "/audit", label: "Audit" },
  { key: "akun", href: "/ubah-password", label: "Akun" },
] as const;

export type NavKey = (typeof NAV)[number]["key"];

export default function AppShell({
  session,
  active,
  children,
}: {
  session: SessionUser;
  active: NavKey;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen pb-24">
      <header className="glass-bar sticky top-0 z-20 border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="truncate text-base font-bold">{APP_NAME}</p>
              <p className="truncate text-xs opacity-70">
                {session.name} ({ROLE_LABEL[session.role]})
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <form action={logoutAction}>
              <button type="submit" className="btn-ghost">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-4">
        <UpdateBanner />
        {children}
      </div>

      <nav className="glass-bar fixed inset-x-0 bottom-0 z-20 border-t" aria-label="Menu utama">
        <div className="mx-auto flex max-w-5xl">
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.key === active ? "page" : undefined}
              className={`nav-link ${item.key === active ? "nav-link-active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
