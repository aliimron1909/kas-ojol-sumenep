"use server";

import { revalidatePath } from "next/cache";
import { writeAudit } from "../lib/audit";
import { requireBendahara } from "../lib/auth";
import { ForbiddenError } from "../lib/permissions";
import { PUBLIC_TOKEN_KEY, deleteSetting, setSetting } from "../lib/queries";
import { generatePublicToken } from "../lib/transparency";

/** Membuat tautan Kas Terbuka baru. Tautan lama otomatis mati. */
export async function createPublicLinkAction(): Promise<void> {
  try {
    const session = await requireBendahara();
    await setSetting(PUBLIC_TOKEN_KEY, generatePublicToken());
    await writeAudit(session, {
      action: "buat_tautan_terbuka",
      targetTable: "app_settings",
      targetId: PUBLIC_TOKEN_KEY,
      summary: "Membuat tautan Kas Terbuka baru",
    });
  } catch (e) {
    if (!(e instanceof ForbiddenError)) throw e;
    return;
  }
  revalidatePath("/ubah-password");
}

export async function disablePublicLinkAction(): Promise<void> {
  try {
    const session = await requireBendahara();
    await deleteSetting(PUBLIC_TOKEN_KEY);
    await writeAudit(session, {
      action: "matikan_tautan_terbuka",
      targetTable: "app_settings",
      targetId: PUBLIC_TOKEN_KEY,
      summary: "Mematikan tautan Kas Terbuka",
    });
  } catch (e) {
    if (!(e instanceof ForbiddenError)) throw e;
    return;
  }
  revalidatePath("/ubah-password");
}
