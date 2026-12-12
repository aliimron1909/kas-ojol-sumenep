"use server";

import { eq } from "drizzle-orm";
import { getDb, schema } from "../../db/client";
import { getSession } from "../../lib/auth";
import { hashPassword, validateNewPassword, verifyPassword } from "../../lib/password";
import type { FormState } from "../actions";

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "Sesi berakhir, silakan masuk lagi" };

  const oldPassword = String(formData.get("oldPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const invalid = validateNewPassword(oldPassword, newPassword, confirm);
  if (invalid) return { error: invalid };

  const db = getDb();
  const rows = await db
    .select({ passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.id, session.id))
    .limit(1);
  const current = rows[0];
  if (!current || !(await verifyPassword(oldPassword, current.passwordHash))) {
    return { error: "Kata sandi lama salah" };
  }

  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(newPassword) })
    .where(eq(schema.users.id, session.id));

  await db.insert(schema.auditLogs).values({
    actorUserId: session.id,
    actorUsername: session.username,
    actorRole: session.role,
    action: "ubah_password",
    targetTable: "users",
    targetId: String(session.id),
    summary: "Mengubah kata sandi sendiri",
  });

  return { ok: "Kata sandi berhasil diubah" };
}
