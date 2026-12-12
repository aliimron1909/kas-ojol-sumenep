import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "../lib/auth";
import { APP_NAME } from "../lib/constants";
import { canMutate } from "../lib/permissions";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

const ROLE_LABEL = { bendahara: "Bendahara", ketua: "Ketua", pengawas: "Pengawas" } as const;

export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{APP_NAME}</h1>
        <p className="mt-1 text-sm opacity-70">
          Halo, {session.name} ({ROLE_LABEL[session.role]})
        </p>
        <p className="mt-1 text-xs opacity-60">
          {canMutate(session.role) ? "Anda dapat mencatat dan mengubah data kas." : "Akses hanya lihat."}
        </p>
      </div>
      <div className="card flex flex-col gap-3 p-6 text-center">
        <p className="text-sm opacity-70">Dashboard kas segera hadir.</p>
        <Link href="/ubah-password" className="text-sm underline">
          Ubah Password
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="btn w-full">
            Keluar
          </button>
        </form>
      </div>
    </main>
  );
}
