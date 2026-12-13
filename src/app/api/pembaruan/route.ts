import { NextResponse } from "next/server";
import { getSession } from "../../../lib/auth";
import { fetchLatestApk } from "../../../lib/github";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  return NextResponse.json({ latest: await fetchLatestApk() });
}
