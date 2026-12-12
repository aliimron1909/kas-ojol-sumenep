import { notFound, redirect } from "next/navigation";
import AppShell from "../../../../components/AppShell";
import { getSession } from "../../../../lib/auth";
import { canMutate } from "../../../../lib/permissions";
import { loadMember } from "../../../../lib/queries";
import MemberForm from "../../member-form";

export const dynamic = "force-dynamic";

export default async function EditMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!canMutate(session.role)) redirect("/anggota");

  const { id } = await params;
  const memberId = Number(id);
  if (!Number.isInteger(memberId) || memberId <= 0) notFound();
  const member = await loadMember(memberId);
  if (!member) notFound();

  return (
    <AppShell session={session} active="anggota">
      <div className="mx-auto max-w-sm">
        <h1 className="mb-4 text-xl font-bold">Ubah anggota</h1>
        <MemberForm member={member} />
      </div>
    </AppShell>
  );
}
