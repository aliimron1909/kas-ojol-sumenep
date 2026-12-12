import { formatDateTimeWib } from "../../../../lib/ledger";
import { buildReportPdf } from "../../../../lib/report-pdf";
import { loadExport } from "../shared";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const data = await loadExport(req);
  if (!data.ok) return data.response;

  const bytes = await buildReportPdf({
    title: "Laporan Kas Ojol Sumenep",
    subtitle: `Periode: ${data.label}`,
    rows: data.rows,
    generatedAt: `Dicetak ${formatDateTimeWib(new Date())} WIB`,
  });
  const body = new Uint8Array(bytes).buffer as ArrayBuffer;
  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="kas-ojol-sumenep-${data.fileTag}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
