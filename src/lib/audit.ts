import { getDb, schema } from "../db/client";
import type { SessionUser } from "./auth";

/** Catat setiap perubahan data ke log audit. */
export async function writeAudit(
  session: SessionUser,
  entry: { action: string; targetTable: string; targetId: string | number | null; summary: string },
): Promise<void> {
  await getDb().insert(schema.auditLogs).values({
    actorUserId: session.id,
    actorUsername: session.username,
    actorRole: session.role,
    action: entry.action,
    targetTable: entry.targetTable,
    targetId: entry.targetId === null ? null : String(entry.targetId),
    summary: entry.summary,
  });
}
