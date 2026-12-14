import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import type { Role } from "./constants";
import { ForbiddenError, assertCanMutate, canImport, canPostAnnouncement, canReviewChangeRequests } from "./permissions";
import { getSetting } from "./queries";
import { SESSION_TTL_SECONDS, isSessionRevoked, sessionRevokeKey } from "./session-revoke";
import { getAuthSecret, signToken, verifyToken } from "./session-token";

export const SESSION_COOKIE = "kas_session";
const SESSION_SECONDS = SESSION_TTL_SECONDS;

export type SessionUser = { id: number; username: string; name: string; role: Role };

export async function createSession(user: SessionUser): Promise<void> {
  const token = signToken(
    { uid: user.id, username: user.username, name: user.name, role: user.role },
    getAuthSecret(),
    Date.now(),
    SESSION_SECONDS * 1000,
  );
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Sesi aktif, dicek ulang ke database agar akun nonaktif atau ganti peran langsung berlaku. */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyToken(token, getAuthSecret(), Date.now());
  if (!payload) return null;

  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, payload.uid))
    .limit(1);
  const user = rows[0];
  if (!user || !user.isActive) return null;
  if (isSessionRevoked(payload.exp, await getSetting(sessionRevokeKey(user.id)))) return null;
  return { id: user.id, username: user.username, name: user.name, role: user.role };
}

/** Sesi pengurus saja. Akun anggota dianggap belum berhak membuka halaman pengurus (null). */
export async function getStaffSession(): Promise<SessionUser | null> {
  const session = await getSession();
  return session && session.role !== "anggota" ? session : null;
}

/** Dipakai setiap Server Action / endpoint yang mengubah data kas. Melempar ForbiddenError (401/403). */
export async function requireBendahara(): Promise<SessionUser> {
  const session = await getSession();
  assertCanMutate(session?.role);
  return session as SessionUser;
}

/** Peninjau usulan anggota: bendahara, ketua, pengawas, atau developer. Melempar ForbiddenError (401/403). */
export async function requireReviewer(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new ForbiddenError(401);
  if (!canReviewChangeRequests(session.role)) throw new ForbiddenError(403);
  return session;
}

/** Khusus akun developer (mis. impor Excel). Melempar ForbiddenError (401/403). */
export async function requireDeveloper(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new ForbiddenError(401);
  if (!canImport(session.role)) throw new ForbiddenError(403);
  return session;
}

/** Pembuat pengumuman: bendahara, ketua, pengawas, atau developer. Melempar ForbiddenError (401/403). */
export async function requirePengurus(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new ForbiddenError(401);
  if (!canPostAnnouncement(session.role)) throw new ForbiddenError(403);
  return session;
}
