import assert from "node:assert/strict";
import { formatRupiah, normalizeWhatsapp } from "../src/lib/format";
import { DEFAULT_MONTHLY_AMOUNT, INITIAL_BALANCE } from "../src/lib/constants";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

check("formatRupiah memberi pemisah ribuan", () => {
  assert.equal(formatRupiah(1930000), "Rp 1.930.000");
  assert.equal(formatRupiah(5000), "Rp 5.000");
  assert.equal(formatRupiah(0), "Rp 0");
  assert.equal(formatRupiah(-25000), "-Rp 25.000");
});

check("normalizeWhatsapp mengubah 08... menjadi 628...", () => {
  assert.equal(normalizeWhatsapp("0812-3456-7890"), "6281234567890");
  assert.equal(normalizeWhatsapp("+62 812 3456 7890"), "6281234567890");
  assert.equal(normalizeWhatsapp("81234567890"), "6281234567890");
});

check("normalizeWhatsapp menolak nomor kosong atau tidak masuk akal", () => {
  assert.equal(normalizeWhatsapp(""), null);
  assert.equal(normalizeWhatsapp(null), null);
  assert.equal(normalizeWhatsapp("123"), null);
  assert.equal(normalizeWhatsapp("0"), null);
});

check("konstanta awal sesuai spesifikasi", () => {
  assert.equal(DEFAULT_MONTHLY_AMOUNT, 5000);
  assert.equal(INITIAL_BALANCE, 1930000);
});

console.log(`\n${passed} pengujian lulus`);
