"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "../db/client";
import { createSession, destroySession } from "../lib/auth";
import { normalizeUsername, verifyPassword, hashPassword } from "../lib/password";
import { createRateLimiter } from "../lib/rate-limit";

export type FormState = { error?: string; ok?: string };

const loginLimiter = createRateLimiter(5, 15 * 60 * 1000);
let dummyHash: string | null = null;

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = normalizeUsername(formData.get("username"));
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Isi username dan kata sandi" };

  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "tidak-diketahui";
  const key = `${username}|${ip}`;

  const limit = loginLimiter.check(key, Date.now());
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterMs / 60000);
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit` };
  }

  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.username, username))
    .limit(1);
  const user = rows[0];

  // Tetap menghitung hash bila akun tidak ada, supaya waktu respons tidak membocorkan nama akun.
  if (!dummyHash) dummyHash = await hashPassword("kata-sandi-palsu");
  const valid = await verifyPassword(password, user ? user.passwordHash : dummyHash);

  if (!user || !user.isActive || !valid) return { error: "Username atau kata sandi salah" };

  loginLimiter.reset(key);
  await createSession({ id: user.id, username: user.username, name: user.name, role: user.role });
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
