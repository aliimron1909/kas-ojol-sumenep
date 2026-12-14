"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "../../db/client";
import { getSession } from "../../lib/auth";
import { isNoChange, validateChangeRequest } from "../../lib/change-request";
import { loadLinkedMemberId, loadMember } from "../../lib/queries";
import { createRateLimiter } from "../../lib/rate-limit";
import type { FormState } from "../actions";

const limiter = createRateLimiter(5, 60 * 60 * 1000);

/** Anggota mengajukan nama sesuai KTP dan nomor WhatsApp. Data berubah hanya setelah pengurus menyetujui. */
export async function submitMyDataAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session || session.role !== "anggota") return { error: "Silakan masuk sebagai anggota" };
  const memberId = await loadLinkedMemberId(session.id);
  const member = memberId ? await loadMember(memberId) : null;
  if (!memberId || !member) return { error: "Akun Anda belum dihubungkan ke data anggota. Hubungi bendahara." };

  if (!limiter.check(String(session.id), Date.now()).allowed) return { error: "Terlalu banyak pengajuan. Coba lagi nanti." };

  const parsed = validateChangeRequest({
    memberId,
    nama: formData.get("nama"),
    whatsapp: formData.get("whatsapp"),
    note: "Diajukan anggota dari akunnya",
  });
  if (!parsed.ok) return { error: parsed.error };
  const input = parsed.value;
  if (isNoChange(member, input)) return { error: "Data yang diisi sama dengan data sekarang" };

  try {
    const db = getDb();
    const [pending] = await db
      .select({ id: schema.memberChangeRequests.id })
      .from(schema.memberChangeRequests)
      .where(and(eq(schema.memberChangeRequests.memberId, memberId), eq(schema.memberChangeRequests.status, "pending")))
      .limit(1);
    if (pending) return { error: "Masih ada pengajuan yang menunggu persetujuan pengurus" };
    await db.insert(schema.memberChangeRequests).values({
      memberId,
      proposedNama: input.nama,
      proposedWhatsapp: input.whatsapp,
      note: input.note,
    });
  } catch {
    return { error: "Fitur belum siap. Hubungi pengurus." };
  }
  revalidatePath("/saya");
  return { ok: "Terkirim. Data berubah setelah disetujui pengurus." };
}
