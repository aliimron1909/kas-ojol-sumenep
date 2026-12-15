import { eq } from "drizzle-orm";
import { getDb, schema } from "../../../../db/client";
import { getSession } from "../../../../lib/auth";
import { loadLinkedMemberId } from "../../../../lib/queries";

export const dynamic = "force-dynamic";

/** Foto bukti transfer: pengurus boleh melihat semua, anggota hanya miliknya sendiri. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });

  let row: { image: string; memberId: number } | undefined;
  try {
    [row] = await getDb()
      .select({ image: schema.paymentProofs.image, memberId: schema.paymentProofs.memberId })
      .from(schema.paymentProofs)
      .where(eq(schema.paymentProofs.id, id))
      .limit(1);
  } catch {
    return new Response(null, { status: 404 });
  }
  if (!row) return new Response(null, { status: 404 });
  if (session.role === "anggota" && (await loadLinkedMemberId(session.id)) !== row.memberId) return new Response(null, { status: 403 });

  return new Response(Buffer.from(row.image, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
