import { eq } from "drizzle-orm";
import { getDb, schema } from "../../../../db/client";
import { getSession } from "../../../../lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });

  let row: { data: string; updatedAt: Date } | undefined;
  try {
    [row] = await getDb()
      .select({ data: schema.userAvatars.data, updatedAt: schema.userAvatars.updatedAt })
      .from(schema.userAvatars)
      .where(eq(schema.userAvatars.userId, id))
      .limit(1);
  } catch {
    return new Response(null, { status: 404 }); // tabel belum dibuat
  }
  if (!row) return new Response(null, { status: 404 });

  const etag = `"${row.updatedAt.getTime()}"`;
  const headers = { ETag: etag, "Cache-Control": "private, max-age=0, must-revalidate" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(Buffer.from(row.data, "base64"), {
    headers: { ...headers, "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff" },
  });
}
