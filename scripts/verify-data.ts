import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { formatRupiah, normalizeWhatsapp } from "../src/lib/format";
import { DEFAULT_MONTHLY_AMOUNT, INITIAL_BALANCE } from "../src/lib/constants";
import { buildImport, cleanName, importTrxCode, parseKasWorkbook } from "../src/lib/import-xlsx";
import { signToken, verifyToken } from "../src/lib/session-token";
import { ForbiddenError, assertCanMutate, canMutate, errorToResponse, guardMutation } from "../src/lib/permissions";
import { createRateLimiter } from "../src/lib/rate-limit";
import { hashPassword, normalizeUsername, validateNewPassword, verifyPassword } from "../src/lib/password";

let passed = 0;
async function check(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

// Membuat berkas xlsx contoh dengan tata letak yang sama seperti "Lembar1".
async function makeSampleWorkbook(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Lembar1");
  const header: (string | Date | null)[] = ["NO", "NAMA", "BULAN TAHUN"];
  ws.addRow(header);
  const months: (string | Date | null)[] = [null, null];
  for (let m = 0; m < 12; m += 1) months.push(new Date(Date.UTC(2026, m, 1)));
  ws.addRow(months);
  ws.addRow([1, "Achmad", 5000, 5000, 5000, 5000]);
  ws.addRow([2, "  Adi   Sumekar ", 5000, 0, 5000]);
  ws.addRow([3, "Irul DPR", 50000]);
  ws.addRow([4, null, 5000]);
  ws.addRow([5, "Belum Bayar"]);
  ws.addRow(["JUMLAH TOTAL", null, 65000]);
  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out as ArrayBuffer);
}

async function main() {
  await check("formatRupiah memberi pemisah ribuan", () => {
    assert.equal(formatRupiah(1930000), "Rp 1.930.000");
    assert.equal(formatRupiah(5000), "Rp 5.000");
    assert.equal(formatRupiah(0), "Rp 0");
    assert.equal(formatRupiah(-25000), "-Rp 25.000");
  });

  await check("normalizeWhatsapp mengubah 08... menjadi 628...", () => {
    assert.equal(normalizeWhatsapp("0812-3456-7890"), "6281234567890");
    assert.equal(normalizeWhatsapp("+62 812 3456 7890"), "6281234567890");
    assert.equal(normalizeWhatsapp("81234567890"), "6281234567890");
  });

  await check("normalizeWhatsapp menolak nomor kosong atau tidak masuk akal", () => {
    assert.equal(normalizeWhatsapp(""), null);
    assert.equal(normalizeWhatsapp(null), null);
    assert.equal(normalizeWhatsapp("123"), null);
    assert.equal(normalizeWhatsapp("0"), null);
  });

  await check("konstanta awal sesuai spesifikasi", () => {
    assert.equal(DEFAULT_MONTHLY_AMOUNT, 5000);
    assert.equal(INITIAL_BALANCE, 1930000);
  });

  await check("cleanName merapikan spasi", () => {
    assert.equal(cleanName("  Adi   Sumekar "), "Adi Sumekar");
    assert.equal(cleanName(null), "");
  });

  await check("importTrxCode tetap dan unik per anggota-bulan", () => {
    assert.equal(importTrxCode(7, 2026, 3), "IMP-202603-007");
    assert.notEqual(importTrxCode(7, 2026, 3), importTrxCode(8, 2026, 3));
    assert.equal(importTrxCode(7, 2026, 3), importTrxCode(7, 2026, 3));
  });

  await check("buildImport membaca anggota dan pembayaran dari baris", () => {
    const rows: unknown[][] = [
      ["NO", "NAMA", "BULAN TAHUN"],
      [null, null, "2026-01-01", "2026-02-01"],
      [1, "Achmad", 5000, 5000],
      [2, "Aden", 5000, 0],
      [3, "", 5000, 5000],
    ];
    const r = buildImport(rows);
    assert.equal(r.members.length, 2);
    assert.equal(r.payments.length, 3);
    assert.equal(r.totalAmount, 15000);
    assert.deepEqual(r.payments[0], { nomorUrut: 1, year: 2026, month: 1, amount: 5000 });
  });

  await check("buildImport menolak nomor urut ganda", () => {
    const rows: unknown[][] = [[], [null, null, "2026-01-01"], [1, "A", 5000], [1, "B", 5000]];
    assert.throws(() => buildImport(rows), /ganda/);
  });

  await check("parseKasWorkbook membaca berkas xlsx contoh", async () => {
    const buf = await makeSampleWorkbook();
    const r = await parseKasWorkbook(buf);
    assert.equal(r.members.length, 4);
    assert.equal(r.members[1].nama, "Adi Sumekar");
    assert.equal(r.payments.length, 4 + 2 + 1);
    assert.equal(r.totalAmount, 20000 + 10000 + 50000);
    const irul = r.payments.find((p) => p.nomorUrut === 3);
    assert.deepEqual(irul, { nomorUrut: 3, year: 2026, month: 1, amount: 50000 });
    assert.equal(r.payments.find((p) => p.nomorUrut === 2 && p.month === 2), undefined);
  });

  const secret = "rahasia-uji-yang-panjangnya-lebih-dari-32-karakter";
  const user = { uid: 1, username: "bendahara_sumenep", name: "Bendahara", role: "bendahara" as const };

  await check("token sesi: tanda tangan benar diterima", () => {
    const token = signToken(user, secret, 1000, 5000);
    const payload = verifyToken(token, secret, 2000);
    assert.equal(payload?.uid, 1);
    assert.equal(payload?.role, "bendahara");
  });

  await check("token sesi: kedaluwarsa, rahasia salah, dan dirusak ditolak", () => {
    const token = signToken(user, secret, 1000, 5000);
    assert.equal(verifyToken(token, secret, 6000), null);
    assert.equal(verifyToken(token, "rahasia-lain-yang-juga-panjang-sekali-ya", 2000), null);
    const [body, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...user, role: "bendahara", uid: 2, exp: 99999 })).toString("base64url");
    assert.equal(verifyToken(`${forged}.${sig}`, secret, 2000), null);
    assert.equal(verifyToken(`${body}.`, secret, 2000), null);
    assert.equal(verifyToken("bukan-token", secret, 2000), null);
  });

  await check("hak akses: hanya bendahara boleh mengubah data", () => {
    assert.equal(canMutate("bendahara"), true);
    assert.equal(canMutate("ketua"), false);
    assert.equal(canMutate("pengawas"), false);
    assert.equal(canMutate(null), false);
    assert.equal(guardMutation("bendahara"), 200);
    assert.equal(guardMutation("ketua"), 403);
    assert.equal(guardMutation("pengawas"), 403);
    assert.equal(guardMutation(null), 401);
  });

  await check("penjaga melempar galat 403 dan respons HTTP 403 untuk non-bendahara", async () => {
    assert.doesNotThrow(() => assertCanMutate("bendahara"));
    assert.throws(() => assertCanMutate("ketua"), (e: unknown) => e instanceof ForbiddenError && e.status === 403);
    let caught: unknown = null;
    try {
      assertCanMutate("pengawas");
    } catch (e) {
      caught = e;
    }
    assert.equal(errorToResponse(caught).status, 403);
  });

  await check("pembatas login: percobaan ke-6 diblokir lalu pulih", () => {
    const limiter = createRateLimiter(5, 1000);
    for (let i = 0; i < 5; i += 1) assert.equal(limiter.check("a", 100 + i).allowed, true);
    assert.equal(limiter.check("a", 200).allowed, false);
    assert.equal(limiter.check("b", 200).allowed, true);
    assert.equal(limiter.check("a", 1200).allowed, true);
    limiter.reset("a");
    assert.equal(limiter.check("a", 1201).allowed, true);
  });

  await check("kata sandi: hash, verifikasi, dan aturan kata sandi baru", async () => {
    assert.equal(normalizeUsername("  Bendahara_Sumenep "), "bendahara_sumenep");
    const h = await hashPassword("rahasia123");
    assert.notEqual(h, "rahasia123");
    assert.equal(await verifyPassword("rahasia123", h), true);
    assert.equal(await verifyPassword("salah", h), false);
    assert.notEqual(validateNewPassword("lama", "pendek", "pendek"), null);
    assert.notEqual(validateNewPassword("lama", "panjangbaru1", "beda"), null);
    assert.notEqual(validateNewPassword("sama12345", "sama12345", "sama12345"), null);
    assert.equal(validateNewPassword("lama", "panjangbaru1", "panjangbaru1"), null);
  });

  const realPath = "data/Kas Ojol Sumenep.xlsx";
  if (existsSync(realPath)) {
    await check("berkas asli: 91 anggota dan total Rp 1.930.000", async () => {
      const r = await parseKasWorkbook(readFileSync(realPath));
      assert.equal(r.members.length, 91);
      assert.equal(r.totalAmount, 1930000);
    });
  } else {
    console.log("lewati - berkas asli tidak ada (tidak disimpan di repo publik)");
  }

  console.log(`\n${passed} pengujian lulus`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
