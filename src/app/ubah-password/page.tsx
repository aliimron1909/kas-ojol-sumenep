import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "../../lib/auth";
import LockToggle from "../../components/LockToggle";
import PublicLinkCard from "../../components/PublicLinkCard";
import UpdateBanner from "../../components/UpdateBanner";
import { APP_VERSION } from "../../lib/constants";
import { canMutate } from "../../lib/permissions";
import { PUBLIC_TOKEN_KEY, getSetting } from "../../lib/queries";
import PasswordForm from "./password-form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-xl font-bold">Ubah Password</h1>
        <p className="mt-1 text-sm opacity-70">Akun: {session.username}</p>
      </div>
      <UpdateBanner />
      <PasswordForm />
      <LockToggle />
      {canMutate(session.role) ? <PublicLinkCard url={publicUrl} /> : null}
      <div className="card flex items-center justify-between gap-3 p-4 text-sm">
        <span>Versi aplikasi {APP_VERSION}</span>
        <Link href="/changelog" className="btn-ghost">
          Apa yang baru
        </Link>
      </div>
      <Link href="/" className="text-center text-sm underline">
        Kembali
      </Link>
    </main>
  );
}
