import { ROLES, type Role } from "./constants";
import { MIN_PASSWORD_LENGTH, normalizeUsername } from "./password";

export const ROLE_LABEL: Record<Role, string> = {
  bendahara: "Bendahara",
  ketua: "Ketua",
  pengawas: "Pengawas",
  developer: "Developer",
  anggota: "Anggota",
};

export function parseRole(value: unknown): Role | null {
  return (ROLES as readonly string[]).includes(String(value)) ? (String(value) as Role) : null;
}

export type NewAccountInput = { name: string; username: string; password: string; role: Role };

/** Validasi akun baru. Mengembalikan data bersih atau pesan galat. */
export function validateNewAccount(raw: {
  name: unknown;
  username: unknown;
  password: unknown;
  role: unknown;
}): { ok: true; value: NewAccountInput } | { ok: false; error: string } {
  const name = String(raw.name ?? "").trim().replace(/\s+/g, " ");
  const username = normalizeUsername(raw.username);
  const password = String(raw.password ?? "");
  const role = parseRole(raw.role);
  if (name.length < 2 || name.length > 60) return { ok: false, error: "Nama harus 2 sampai 60 karakter" };
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { ok: false, error: "Username 3 sampai 30 karakter: huruf kecil, angka, titik, garis bawah, atau strip" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter` };
  }
  if (!role) return { ok: false, error: "Peran tidak dikenal" };
  return { ok: true, value: { name, username, password, role } };
}

export type AccountLite = { id: number; role: Role; isActive: boolean };

/**
 * Periksa perubahan peran/status akun. Mengembalikan pesan galat, atau null bila boleh.
 * Aturan: tidak boleh menonaktifkan atau menurunkan akun sendiri, dan harus selalu ada minimal satu developer aktif.
 */
export function checkAccountChange(
  accounts: AccountLite[],
  targetId: number,
  actorId: number,
  next: { role?: Role; isActive?: boolean },
): string | null {
  const target = accounts.find((a) => a.id === targetId);
  if (!target) return "Akun tidak ditemukan";
  const newRole = next.role ?? target.role;
  const newActive = next.isActive ?? target.isActive;
  if (targetId === actorId && (!newActive || newRole !== target.role)) {
    return "Akun yang sedang dipakai tidak bisa dinonaktifkan atau diubah perannya";
  }
  const developersAfter = accounts.filter((a) => {
    const role = a.id === targetId ? newRole : a.role;
    const active = a.id === targetId ? newActive : a.isActive;
    return role === "developer" && active;
  }).length;
  if (developersAfter < 1) return "Harus ada minimal satu akun developer yang aktif";
  return null;
}

/** Nama tampilan: 2 sampai 60 karakter, spasi ganda dirapikan. */
export function validateDisplayName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const value = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (value.length < 2 || value.length > 60) return { ok: false, error: "Nama harus 2 sampai 60 karakter" };
  return { ok: true, value };
}

export const USERNAME_HELP = "Username 3 sampai 30 karakter: huruf kecil, angka, titik, garis bawah, atau strip";

export function validateUsername(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const value = normalizeUsername(raw);
  if (!/^[a-z0-9._-]{3,30}$/.test(value)) return { ok: false, error: USERNAME_HELP };
  return { ok: true, value };
}

/** Username akun developer tetap (dipakai oleh seed dan akun super admin). */
export function canChangeUsername(role: Role): boolean {
  return role !== "developer";
}
