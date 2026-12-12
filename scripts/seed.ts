import { readFileSync } from "node:fs";
import { getDb, schema } from "../src/db/client";
import { importTrxCode, parseKasWorkbook } from "../src/lib/import-xlsx";
import { hashPassword } from "../src/lib/password";

// Seed idempoten: boleh dijalankan berulang kali, data yang sudah ada tidak diubah
// dan tidak diduplikasi.
async function main() {
  const base64 = (process.env.SEED_XLSX_BASE64 ?? "").replace(/\s/g, "");
  const path = process.env.SEED_XLSX_PATH ?? "data/Kas Ojol Sumenep.xlsx";
  const buffer = base64 ? Buffer.from(base64, "base64") : readFileSync(path);

  const data = await parseKasWorkbook(buffer);
  console.log(
    `Terbaca: ${data.members.length} anggota, ${data.payments.length} pembayaran, total Rp ${data.totalAmount}`,
  );

  const db = getDb();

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

  // Akun awal. Hanya dibuat bila belum ada, jadi kata sandi yang sudah diganti tidak tertimpa.
  const accounts = [
    { name: "Bendahara Sumenep", username: "bendahara_sumenep", role: "bendahara" as const, env: "SEED_PASSWORD_BENDAHARA" },
    { name: "Ketua Sumenep", username: "ketua_sumenep", role: "ketua" as const, env: "SEED_PASSWORD_KETUA" },
    { name: "Pengawas Sumenep", username: "pengawas_sumenep", role: "pengawas" as const, env: "SEED_PASSWORD_PENGAWAS" },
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

  console.log("Seed selesai.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
