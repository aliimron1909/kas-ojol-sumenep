import type { Role } from "./constants";

export class ForbiddenError extends Error {
  status: 401 | 403;
  constructor(status: 401 | 403) {
    super(status === 401 ? "Silakan masuk terlebih dahulu" : "Akses ditolak: akun Anda hanya bisa melihat data");
    this.status = status;
  }
}

/**
 * Bendahara dan akun developer (super admin) boleh menambah, mengubah, atau menghapus data kas.
 * Ketua dan pengawas hanya melihat. Semua perubahan tercatat di log audit beserta perannya.
 */
export function canMutate(role: Role | null | undefined): boolean {
  return role === "bendahara" || role === "developer";
}

/** Akun anggota hanya melihat data dirinya sendiri; semua peran lain adalah pengurus. */
export function isStaff(role: Role | null | undefined): boolean {
  return !!role && role !== "anggota";
}

/** Membuat dan mengelola akun anggota: bendahara dan developer. */
export function canManageMemberAccounts(role: Role | null | undefined): boolean {
  return canMutate(role);
}

/** Impor Excel hanya untuk akun developer. */
export function canImport(role: Role | null | undefined): boolean {
  return role === "developer";
}

/**
 * Usulan ganti nama/nomor WhatsApp dari anggota boleh disetujui atau ditolak oleh salah satu dari
 * empat akun: bendahara, ketua, pengawas, atau developer. Keputusan tercatat di log audit beserta perannya.
 */
export function canReviewChangeRequests(role: Role | null | undefined): boolean {
  return role === "bendahara" || role === "ketua" || role === "pengawas" || role === "developer";
}

/** Pengumuman untuk anggota boleh dibuat oleh salah satu dari empat akun pengurus. */
export function canPostAnnouncement(role: Role | null | undefined): boolean {
  return role === "bendahara" || role === "ketua" || role === "pengawas" || role === "developer";
}

/** Status HTTP untuk percobaan mengubah data: 200 diizinkan, 401 belum masuk, 403 ditolak. */
export function guardMutation(role: Role | null | undefined): 200 | 401 | 403 {
  if (!role) return 401;
  return canMutate(role) ? 200 : 403;
}

export function assertCanMutate(role: Role | null | undefined): void {
  const status = guardMutation(role);
  if (status !== 200) throw new ForbiddenError(status);
}

/** Ubah galat penjaga menjadi respons HTTP untuk Route Handler. */
export function errorToResponse(error: unknown): Response {
  if (error instanceof ForbiddenError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: "Terjadi kesalahan" }, { status: 500 });
}
