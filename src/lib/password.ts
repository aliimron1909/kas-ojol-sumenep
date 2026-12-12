import { compare, hash } from "bcryptjs";

export const MIN_PASSWORD_LENGTH = 8;

export function normalizeUsername(input: unknown): string {
  return String(input ?? "").trim().toLowerCase();
}

export function hashPassword(plain: string): Promise<string> {
  return hash(plain, 10);
}

export function verifyPassword(plain: string, passwordHash: string): Promise<boolean> {
  return compare(plain, passwordHash);
}

/** Mengembalikan pesan galat, atau null bila kata sandi baru valid. */
export function validateNewPassword(oldPassword: string, newPassword: string, confirm: string): string | null {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter`;
  }
  if (newPassword !== confirm) return "Konfirmasi kata sandi tidak sama";
  if (newPassword === oldPassword) return "Kata sandi baru harus berbeda dari yang lama";
  return null;
}
