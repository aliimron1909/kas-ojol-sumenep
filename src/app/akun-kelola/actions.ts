"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "../../db/client";
import { canChangeUsername, checkAccountChange, parseRole, validateNewAccount, validateUsername, ROLE_LABEL } from "../../lib/account";
import { writeAudit } from "../../lib/audit";
import { requireDeveloper } from "../../lib/auth";
import { ForbiddenError } from "../../lib/permissions";
import { MIN_PASSWORD_LENGTH, hashPassword } from "../../lib/password";
import type { FormState } from "../actions";

const FORBIDDEN: FormState = { error: "Hanya akun developer yang boleh mengelola akun" };

export async function createAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await requireDeveloper();
    const parsed = validateNewAccount({
      name: formData.get("name"),
      username: formData.get("username"),
      password: formData.get("password"),
      role: formData.get("role"),
    });
    if (!parsed.ok) return { error: parsed.error };
    const v = parsed.value;
    const db = getDb();
    const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, v.username)).limit(1);
    if (exists) return { error: "Username sudah dipakai" };
    const [created] = await db
      .insert(schema.users)
      .values({ name: v.name, username: v.username, passwordHash: await hashPassword(v.password), role: v.role })
      .returning({ id: schema.users.id });
    await writeAudit(session, {
      action: "tambah_akun",
      targetTable: "users",
      targetId: created?.id ?? null,
      summary: `Menambah akun ${v.username} (${ROLE_LABEL[v.role]})`,
    });
    revalidatePath("/akun-kelola");
    return { ok: `Akun ${v.username} dibuat` };
  } catch (e) {
    if (e instanceof ForbiddenError) return FORBIDDEN;
    throw e;
  }
}

async function loadAccounts() {
  return getDb()
    .select({ id: schema.users.id, username: schema.users.username, role: schema.users.role, isActive: schema.users.isActive })
    .from(schema.users);
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  try {
    const session = await requireDeveloper();
    const id = Number(formData.get("id"));
    const role = parseRole(formData.get("role"));
    if (!Number.isInteger(id) || !role) return;
    const accounts = await loadAccounts();
    if (checkAccountChange(accounts, id, session.id, { role })) return;
    const target = accounts.find((a) => a.id === id);
    if (!target || target.role === role) return;
    await getDb().update(schema.users).set({ role }).where(eq(schema.users.id, id));
    await writeAudit(session, {
      action: "ubah_peran_akun",
      targetTable: "users",
      targetId: id,
      summary: `Mengubah peran ${target.username}: ${ROLE_LABEL[target.role]} menjadi ${ROLE_LABEL[role]}`,
    });
    revalidatePath("/akun-kelola");
  } catch (e) {
    if (!(e instanceof ForbiddenError)) throw e;
  }
}

export async function toggleActiveAction(formData: FormData): Promise<void> {
  try {
    const session = await requireDeveloper();
    const id = Number(formData.get("id"));
    if (!Number.isInteger(id)) return;
    const accounts = await loadAccounts();
    const target = accounts.find((a) => a.id === id);
    if (!target) return;
    const next = !target.isActive;
    if (checkAccountChange(accounts, id, session.id, { isActive: next })) return;
    await getDb().update(schema.users).set({ isActive: next }).where(eq(schema.users.id, id));
    await writeAudit(session, {
      action: next ? "aktifkan_akun" : "nonaktifkan_akun",
      targetTable: "users",
      targetId: id,
      summary: `${next ? "Mengaktifkan" : "Menonaktifkan"} akun ${target.username}`,
    });
    revalidatePath("/akun-kelola");
  } catch (e) {
    if (!(e instanceof ForbiddenError)) throw e;
  }
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await requireDeveloper();
    const id = Number(formData.get("id"));
    const password = String(formData.get("password") ?? "");
    if (!Number.isInteger(id)) return { error: "Akun tidak valid" };
    if (password.length < MIN_PASSWORD_LENGTH) return { error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter` };
    const [target] = await getDb().select({ username: schema.users.username }).from(schema.users).where(eq(schema.users.id, id)).limit(1);
    if (!target) return { error: "Akun tidak ditemukan" };
    await getDb().update(schema.users).set({ passwordHash: await hashPassword(password) }).where(eq(schema.users.id, id));
    await writeAudit(session, {
      action: "reset_password_akun",
      targetTable: "users",
      targetId: id,
      summary: `Mengatur ulang kata sandi akun ${target.username}`,
    });
    return { ok: "Kata sandi diganti" };
  } catch (e) {
    if (e instanceof ForbiddenError) return FORBIDDEN;
    throw e;
  }
}

export async function renameUsernameAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await requireDeveloper();
    const id = Number(formData.get("id"));
    if (!Number.isInteger(id)) return { error: "Akun tidak valid" };
    const parsed = validateUsername(formData.get("username"));
    if (!parsed.ok) return { error: parsed.error };
    const db = getDb();
    const [target] = await db
      .select({ username: schema.users.username, role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1);
    if (!target) return { error: "Akun tidak ditemukan" };
    if (!canChangeUsername(target.role)) return { error: "Username akun developer tetap dan tidak bisa diubah" };
    if (parsed.value === target.username) return { ok: "Username tidak berubah" };
    const [taken] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, parsed.value)).limit(1);
    if (taken) return { error: "Username sudah dipakai" };
    await db.update(schema.users).set({ username: parsed.value }).where(eq(schema.users.id, id));
    await writeAudit(session, {
      action: "ubah_username_akun",
      targetTable: "users",
      targetId: id,
      summary: `Mengubah username ${target.username} menjadi ${parsed.value}`,
    });
    revalidatePath("/akun-kelola");
    return { ok: "Username diganti" };
  } catch (e) {
    if (e instanceof ForbiddenError) return FORBIDDEN;
    throw e;
  }
}
