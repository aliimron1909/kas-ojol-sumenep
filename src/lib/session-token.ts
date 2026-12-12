import { createHmac, timingSafeEqual } from "node:crypto";
import { ROLES, type Role } from "./constants";

export type TokenPayload = {
  uid: number;
  username: string;
  name: string;
  role: Role;
  exp: number;
};

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET ?? "";
  if (secret.length < 32) throw new Error("AUTH_SECRET belum diisi (minimal 32 karakter)");
  return secret;
}

function sign(body: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(body).digest();
}

/** Token sesi bertanda tangan HMAC-SHA256: base64url(payload).base64url(tanda tangan). */
export function signToken(
  data: Omit<TokenPayload, "exp">,
  secret: string,
  nowMs: number,
  ttlMs: number,
): string {
  const body = Buffer.from(JSON.stringify({ ...data, exp: nowMs + ttlMs })).toString("base64url");
  return `${body}.${sign(body, secret).toString("base64url")}`;
}

export function verifyToken(token: string, secret: string, nowMs: number): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [body, signature] = parts;

  const expected = sign(body, secret);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<TokenPayload>;
    if (
      typeof p.uid !== "number" ||
      typeof p.username !== "string" ||
      typeof p.name !== "string" ||
      typeof p.exp !== "number" ||
      typeof p.role !== "string" ||
      !(ROLES as readonly string[]).includes(p.role)
    ) {
      return null;
    }
    if (p.exp <= nowMs) return null;
    return p as TokenPayload;
  } catch {
    return null;
  }
}
