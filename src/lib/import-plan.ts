import type { ImportMember } from "./import-xlsx";

export type ExistingMember = { id: number; nomorUrut: number; nama: string };
export type MemberSyncPlan = {
  toInsert: ImportMember[];
  toRename: { id: number; nama: string; from: string }[];
  unchanged: number;
  /** Anggota yang ada di database tetapi tidak ada di berkas (tidak dihapus). */
  missingFromFile: number;
};

/** Cocokkan anggota berkas dengan database berdasarkan nomor urut. */
export function planMemberSync(existing: ExistingMember[], incoming: ImportMember[]): MemberSyncPlan {
  const byNomor = new Map(existing.map((m) => [m.nomorUrut, m]));
  const incomingNomor = new Set(incoming.map((m) => m.nomorUrut));
  const toInsert: ImportMember[] = [];
  const toRename: MemberSyncPlan["toRename"] = [];
  let unchanged = 0;

  for (const m of incoming) {
    const found = byNomor.get(m.nomorUrut);
    if (!found) toInsert.push(m);
    else if (found.nama !== m.nama) toRename.push({ id: found.id, nama: m.nama, from: found.nama });
    else unchanged += 1;
  }
  const missingFromFile = existing.filter((m) => !incomingNomor.has(m.nomorUrut)).length;
  return { toInsert, toRename, unchanged, missingFromFile };
}
