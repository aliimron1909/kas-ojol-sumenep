import { redirect } from "next/navigation";
import AppShell from "../../../components/AppShell";
import { getStaffSession } from "../../../lib/auth";
import { canMutate } from "../../../lib/permissions";
import MemberForm from "../member-form";

export const dynamic = "force-dynamic";

export default async function NewMemberPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!canMutate(session.role)) redirect("/anggota");

  return (
    <AppShell session={session} active="anggota">
      <div className="mx-auto max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Tambah anggota</h1>
        <MemberForm />
      </div>
    </AppShell>
  );
}
