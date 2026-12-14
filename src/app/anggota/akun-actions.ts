"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "../../db/client";
import { validateNewAccount } from "../../lib/account";
import { writeAudit } from "../../lib/audit";
import { getSession } from "../../lib/auth";
import { loadMember, loadMemberAccount } from "../../lib/queries";
import { canManageMemberAccounts } from "../../lib/permissions";
import { hashPassword } from "../../lib/password";
import type { FormState } from "../actions";

export type AccountFormState = FormState & { whatsappText?: string };

async function requireManager() {
  const session = await getSession();
  if (!session || !canManageMemberAccounts(session.role)) return null;
  return session;
}

export async function createMemberAccountAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const session = await requireManager();
  if (!session) return { error: "Hanya bendahara dan developer yang boleh membuat akun anggota" };
  const memberId = Number(formData.get("memberId"));
  const member = Number.isInteger(memberId) ? await loadMember(memberId) : null;
  if (!member) return { error: "Anggota tidak ditemukan" };
  if (await loadMemberAccount(memberId)) return { error: "Anggota ini sudah punya akun" };

  const parsed = validateNewAccount({
    name: member.nama,
    username: formData.get("username"),
    password: formData.get("password"),
    role: "anggota",
  });
  if (!parsed.ok) return { error: parsed.error };
  const v = parsed.value;

  const db = getDb();
  const [taken] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, v.username)).limit(1);
  if (taken) return { error: "Username sudah dipakai, pilih yang lain" };

  const [created] = await db
    .insert(schema.users)
    .values({ name: v.name, username: v.username, passwordHash: await hashPassword(v.password), role: "anggota" })
    .returning({ id: schema.users.id });
  if (!created) return { error: "Gagal membuat akun" };
  try {
    await db.insert(schema.memberAccounts).values({ userId: created.id, memberId });
  } catch {
    await db.delete(schema.users).where(eq(schema.users.id, created.id));
    return { error: "Tabel akun anggota belum siap. Jalankan workflow Database (tabel dan seed) dulu." };
  }
  await writeAudit(session, {
    action: "tambah_akun_anggota",
    targetTable: "users",
    targetId: created.id,
    summary: `Membuat akun anggota ${v.username} untuk ${member.nama} (no. ${member.nomorUrut})`,
  });
  revalidatePath(`/anggota/${memberId}/akun`);
  return { ok: `Akun ${v.username} dibuat. Kirim username dan kata sandi ke anggota.` };
}

async function loadOwnedAccount(memberId: number) {
  const account = await loadMemberAccount(memberId);
  return account;
}

export async function resetMemberPasswordAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const session = await requireManager();
  if (!session) return { error: "Hanya bendahara dan developer yang boleh mengelola akun anggota" };
  const memberId = Number(formData.get("memberId"));
  const password = String(formData.get("password") ?? "");
  const account = Number.isInteger(memberId) ? await loadOwnedAccount(memberId) : null;
  if (!account) return { error: "Akun anggota tidak ditemukan" };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter" };
  await getDb().update(schema.users).set({ passwordHash: await hashPassword(password) }).where(eq(schema.users.id, account.userId));
  await writeAudit(session, {
    action: "ganti_sandi_akun_anggota",
    targetTable: "users",
    targetId: account.userId,
    summary: `Mengganti kata sandi akun anggota ${account.username}`,
  });
  return { ok: "Kata sandi diganti. Kirim kata sandi baru ke anggota." };
}

export async function toggleMemberAccountAction(formData: FormData): Promise<void> {
  const session = await requireManager();
  if (!session) return;
  const memberId = Number(formData.get("memberId"));
  const account = Number.isInteger(memberId) ? await loadOwnedAccount(memberId) : null;
  if (!account) return;
  await getDb().update(schema.users).set({ isActive: !account.isActive }).where(eq(schema.users.id, account.userId));
  await writeAudit(session, {
    action: account.isActive ? "nonaktifkan_akun_anggota" : "aktifkan_akun_anggota",
    targetTable: "users",
    targetId: account.userId,
    summary: `${account.isActive ? "Menonaktifkan" : "Mengaktifkan"} akun anggota ${account.username}`,
  });
  revalidatePath(`/anggota/${memberId}/akun`);
}
