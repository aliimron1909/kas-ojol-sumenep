"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "../../db/client";
import { requireBendahara, type SessionUser } from "../../lib/auth";
import { writeAudit } from "../../lib/audit";
import { nextNomorUrut, validateMemberInput } from "../../lib/kas";
import { ForbiddenError } from "../../lib/permissions";
import type { FormState } from "../actions";

async function guard(): Promise<{ session: SessionUser } | { error: string }> {
  try {
    return { session: await requireBendahara() };
  } catch (e) {
    if (e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
}

export async function createMemberAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("error" in g) return { error: g.error };

  const parsed = validateMemberInput({
    nama: formData.get("nama"),
    whatsapp: formData.get("whatsapp"),
    platform: formData.get("platform"),
  });
  if (!parsed.ok) return { error: parsed.error };

  const db = getDb();
  const existing = await db.select({ n: schema.members.nomorUrut }).from(schema.members);
  const inserted = await db
    .insert(schema.members)
    .values({
      nomorUrut: nextNomorUrut(existing.map((e) => e.n)),
      nama: parsed.value.nama,
      whatsappNumber: parsed.value.whatsappNumber,
      platform: parsed.value.platform,
    })
    .returning({ id: schema.members.id });

  await writeAudit(g.session, {
    action: "tambah_anggota",
    targetTable: "members",
    targetId: inserted[0]?.id ?? null,
    summary: `Menambah anggota ${parsed.value.nama}`,
  });

  revalidatePath("/anggota");
  revalidatePath("/");
  redirect("/anggota");
}

export async function updateMemberAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("error" in g) return { error: g.error };

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "Anggota tidak ditemukan" };

  const parsed = validateMemberInput({
    nama: formData.get("nama"),
    whatsapp: formData.get("whatsapp"),
    platform: formData.get("platform"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const isActive = formData.get("isActive") === "on";

  const updated = await getDb()
    .update(schema.members)
    .set({
      nama: parsed.value.nama,
      whatsappNumber: parsed.value.whatsappNumber,
      platform: parsed.value.platform,
      isActive,
    })
    .where(eq(schema.members.id, id))
    .returning({ id: schema.members.id });
  if (!updated.length) return { error: "Anggota tidak ditemukan" };

  await writeAudit(g.session, {
    action: isActive ? "ubah_anggota" : "nonaktifkan_anggota",
    targetTable: "members",
    targetId: id,
    summary: `${isActive ? "Mengubah" : "Menonaktifkan"} anggota ${parsed.value.nama}`,
  });

  revalidatePath("/anggota");
  revalidatePath("/");
  redirect("/anggota");
}
