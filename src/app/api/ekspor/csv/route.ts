import { toCsv } from "../../../../lib/ledger";
import { loadExport } from "../shared";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const data = await loadExport(req);
  if (!data.ok) return data.response;

  // BOM agar Excel di HP/PC membaca huruf dengan benar.
  const body = "﻿" + toCsv(data.rows);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kas-ojol-sumenep-${data.fileTag}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
