import { readFileSync } from "node:fs";
import { and, inArray, like, ilike } from "drizzle-orm";
import { getDb, schema } from "../src/db/client";
import { importTrxCode, parseKasWorkbook } from "../src/lib/import-xlsx";
import { hashPassword } from "../src/lib/password";

// Seed idempoten: boleh dijalankan berulang kali, data yang sudah ada tidak diubah
// dan tidak diduplikasi.
async function main() {
  const db = getDb();

  // Akun awal. Hanya dibuat bila belum ada, jadi kata sandi yang sudah diganti tidak tertimpa.
  const accounts = [
    { name: "Bendahara Sumenep", username: "bendahara_sumenep", role: "bendahara" as const, env: "SEED_PASSWORD_BENDAHARA" },
    { name: "Ketua Sumenep", username: "ketua_sumenep", role: "ketua" as const, env: "SEED_PASSWORD_KETUA" },
    { name: "Pengawas Sumenep", username: "pengawas_sumenep", role: "pengawas" as const, env: "SEED_PASSWORD_PENGAWAS" },
    { name: "Developer (aliimron)", username: "aliimron", role: "developer" as const, env: "SEED_PASSWORD_DEVELOPER" },
  ];
  for (const acc of accounts) {
    const plain = process.env[acc.env] ?? "";
    if (plain.length < 8) {
      console.warn(`Lewati akun ${acc.username}: ${acc.env} belum diisi (minimal 8 karakter)`);
      continue;
    }
    await db
      .insert(schema.users)
      .values({ name: acc.name, username: acc.username, role: acc.role, passwordHash: await hashPassword(plain) })
      .onConflictDoNothing();
  }

  // Pembersihan: baris "JUMLAH TOTAL" sempat terimpor sebagai anggota. Hapus beserta iuran impornya.
  const junk = await db
    .select({ id: schema.members.id })
    .from(schema.members)
    .where(ilike(schema.members.nama, "jumlah%"));
  if (junk.length) {
    const junkIds = junk.map((j) => j.id);
    await db
      .delete(schema.monthlyPayments)
      .where(and(inArray(schema.monthlyPayments.memberId, junkIds), like(schema.monthlyPayments.trxCode, "IMP-%")));
    const left = await db
      .select({ memberId: schema.monthlyPayments.memberId })
      .from(schema.monthlyPayments)
      .where(inArray(schema.monthlyPayments.memberId, junkIds));
    const keep = new Set(left.map((l) => l.memberId));
    const removable = junkIds.filter((id) => !keep.has(id));
    if (removable.length) await db.delete(schema.members).where(inArray(schema.members.id, removable));
    console.log(`Dibersihkan: ${removable.length} baris ringkasan salah impor`);
  }

  const base64 = (process.env.SEED_XLSX_BASE64 ?? "").replace(/\s/g, "");
  const path = process.env.SEED_XLSX_PATH ?? "data/Kas Ojol Sumenep.xlsx";
  const buffer = base64 ? Buffer.from(base64, "base64") : readFileSync(path);
  console.log(`Secret Base64: ${base64.length} karakter, hasil: ${buffer.length} byte (berkas awal: 23720 karakter / 17789 byte)`);
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw new Error("Isi SEED_XLSX_BASE64 rusak atau terpotong. Salin ulang seluruh isi berkas dengan pilih semua lalu salin, lalu simpan ulang Secret.");
  }

  let data;
  try {
    data = await parseKasWorkbook(buffer);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Berkas xlsx tidak bisa dibaca (${detail}). Kemungkinan SEED_XLSX_BASE64 terpotong: isi ulang Secret dengan seluruh isi berkas.`);
  }
  console.log(
    `Terbaca: ${data.members.length} anggota, ${data.payments.length} pembayaran, total Rp ${data.totalAmount}`,
  );

  await db
    .insert(schema.members)
    .values(data.members.map((m) => ({ nomorUrut: m.nomorUrut, nama: m.nama, platform: "lainnya" as const })))
    .onConflictDoNothing();

  const stored = await db
    .select({ id: schema.members.id, nomorUrut: schema.members.nomorUrut })
    .from(schema.members);
  const idByNomor = new Map(stored.map((s) => [s.nomorUrut, s.id]));

  const rows = data.payments.map((p) => {
    const memberId = idByNomor.get(p.nomorUrut);
    if (memberId === undefined) throw new Error(`Anggota nomor ${p.nomorUrut} tidak ditemukan`);
    return {
      memberId,
      year: p.year,
      month: p.month,
      amount: p.amount,
      trxCode: importTrxCode(p.nomorUrut, p.year, p.month),
      notes: "Impor data awal",
      paidAt: new Date(Date.UTC(p.year, p.month - 1, 1)),
    };
  });

  for (let i = 0; i < rows.length; i += 200) {
    await db
      .insert(schema.monthlyPayments)
      .values(rows.slice(i, i + 200))
      .onConflictDoNothing();
  }

  console.log("Seed selesai.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
