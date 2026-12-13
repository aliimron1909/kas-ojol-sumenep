"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb, schema } from "../../../../db/client";
import { isNoChange, validateChangeRequest } from "../../../../lib/change-request";
import { PUBLIC_TOKEN_KEY, getSetting } from "../../../../lib/queries";
import { createRateLimiter } from "../../../../lib/rate-limit";
import { isValidTokenShape, tokensEqual } from "../../../../lib/transparency";
import type { FormState } from "../../../actions";

const limiter = createRateLimiter(5, 60 * 60 * 1000);

/** Usulan dari anggota (tanpa login, lewat tautan Kas Terbuka). Tidak mengubah data sebelum disetujui. */
export async function submitChangeRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  if (!isValidTokenShape(token) || !tokensEqual(token, await getSetting(PUBLIC_TOKEN_KEY))) {
    return { error: "Tautan tidak berlaku lagi. Minta tautan baru ke bendahara." };
  }

  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "tidak-diketahui";
  const limit = limiter.check(ip, Date.now());
  if (!limit.allowed) return { error: "Terlalu banyak usulan. Coba lagi nanti." };

  const parsed = validateChangeRequest({
    memberId: formData.get("memberId"),
    nama: formData.get("nama"),
    whatsapp: formData.get("whatsapp"),
    note: formData.get("catatan"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const input = parsed.value;

  const db = getDb();
  const [member] = await db.select().from(schema.members).where(eq(schema.members.id, input.memberId)).limit(1);
  if (!member || !member.isActive) return { error: "Anggota tidak ditemukan" };
  if (isNoChange(member, input)) return { error: "Data yang diusulkan sama dengan data sekarang" };

  const [pending] = await db
    .select({ id: schema.memberChangeRequests.id })
    .from(schema.memberChangeRequests)
    .where(and(eq(schema.memberChangeRequests.memberId, input.memberId), eq(schema.memberChangeRequests.status, "pending")))
    .limit(1);
  if (pending) return { error: "Sudah ada usulan untuk nama ini yang menunggu persetujuan pengurus" };

  await db.insert(schema.memberChangeRequests).values({
    memberId: input.memberId,
    proposedNama: input.nama,
    proposedWhatsapp: input.whatsapp,
    note: input.note,
  });
  return { ok: "Usulan terkirim. Pengurus akan memeriksanya sebelum data diubah." };
}
