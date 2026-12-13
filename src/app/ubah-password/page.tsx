import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell, { initials } from "../../components/AppShell";
import LockToggle from "../../components/LockToggle";
import ProfileForms from "../../components/ProfileForms";
import PublicLinkCard from "../../components/PublicLinkCard";
import ThemeToggle from "../../components/ThemeToggle";
import { ROLE_LABEL, canChangeUsername } from "../../lib/account";
import { getSession } from "../../lib/auth";
import { APP_VERSION } from "../../lib/constants";
import { canImport, canMutate } from "../../lib/permissions";
import { PUBLIC_TOKEN_KEY, getSetting } from "../../lib/queries";
import { logoutAction } from "../actions";
import PasswordForm from "./password-form";

export const dynamic = "force-dynamic";

export default async function AkunPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  let publicUrl: string | null = null;
  if (canMutate(session.role)) {
    const token = await getSetting(PUBLIC_TOKEN_KEY);
    if (token) {
      const h = await headers();
      const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
      const proto = h.get("x-forwarded-proto") ?? "https";
      publicUrl = `${proto}://${host}/terbuka/${token}`;
    }
  }

  return (
    <AppShell session={session} active="akun">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <section className="card flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{session.name}</p>
            <p className="text-sm opacity-70">
              @{session.username} · {ROLE_LABEL[session.role]}
            </p>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost">
              Keluar
            </button>
          </form>
        </section>

        <ProfileForms
          userId={session.id}
          initials={initials(session.name)}
          name={session.name}
          username={session.username}
          canEditUsername={canChangeUsername(session.role)}
        />

        <section className="card flex flex-col p-2 text-sm">
          <Link href="/tunggakan" className="rounded-lg px-3 py-3 font-medium">
            Daftar tunggakan dan pengingat
          </Link>
          <Link href="/usulan" className="rounded-lg px-3 py-3 font-medium">
            Usulan ubah data anggota
          </Link>
          <Link href="/laporan" className="rounded-lg px-3 py-3 font-medium">
            Laporan bulanan
          </Link>
          {canImport(session.role) ? (
            <Link href="/akun-kelola" className="rounded-lg px-3 py-3 font-medium">
              Kelola akun
            </Link>
          ) : null}
        </section>

        <section className="card flex items-center justify-between gap-3 p-4 text-sm">
          <span>Tema tampilan</span>
          <ThemeToggle />
        </section>

        <LockToggle />
        {canMutate(session.role) ? <PublicLinkCard url={publicUrl} /> : null}

        <h2 className="mt-2 text-sm font-semibold">Ubah kata sandi</h2>
        <PasswordForm />

        <section className="card flex items-center justify-between gap-3 p-4 text-sm">
          <span>Versi aplikasi {APP_VERSION}</span>
          <Link href="/changelog" className="btn-ghost">
            Apa yang baru
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
