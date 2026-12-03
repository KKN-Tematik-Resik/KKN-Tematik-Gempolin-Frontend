import test from "node:test";
import assert from "node:assert/strict";
import {
  bankSampahMockDataset,
  calculateBankSampahCategoryTotal,
  calculateCategoryShare,
  clampPaginationPage,
  resolveBankSampahPeriod,
} from "./bank-sampah-data.ts";

test("bankSampahMockDataset menyediakan 6 periode bulanan dan 12 kategori konsisten", () => {
  assert.equal(bankSampahMockDataset.defaultPeriode, "2026-11");
  assert.equal(bankSampahMockDataset.daftarPeriode.length, 6);
  assert.equal(bankSampahMockDataset.trenBulanan.length, 6);

  for (const period of bankSampahMockDataset.daftarPeriode) {
    assert.equal(period.kategori.length, 12);
    const { totalBeratKg, totalSetoran } = calculateBankSampahCategoryTotal(
      period.kategori,
    );
    assert.equal(period.totalBeratKg, totalBeratKg);
    assert.equal(period.totalSetoran, totalSetoran);
  }
});

test("resolveBankSampahPeriod fallback ke defaultPeriode untuk parameter invalid atau kosong", () => {
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "2026-09").periode,
    "2026-09",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "2099-99").periode,
    "2026-11",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, "").periode,
    "2026-11",
  );
  assert.equal(
    resolveBankSampahPeriod(bankSampahMockDataset, null).periode,
    "2026-11",
  );
});

test("BR-07: berat 0 kg nyata dibedakan dari null dan porsi tidak menghasilkan NaN/Infinity", () => {
  const sample = [
    {
      id: "a",
      kode: "BS-01",
      namaKategori: "Botol PET",
      kelompok: "plastik",
      beratKg: 100,
      beratBulanLaluKg: 80,
      jumlahSetoran: 10,
    },
    {
      id: "b",
      kode: "BS-02",
      namaKategori: "Elektronik Ringan",
      kelompok: "lainnya",
      beratKg: 0,
      beratBulanLaluKg: 5,
      jumlahSetoran: 0,
    },
    {
      id: "c",
      kode: "BS-03",
      namaKategori: "Minyak Jelantah",
      kelompok: "lainnya",
      beratKg: null,
      beratBulanLaluKg: 12,
      jumlahSetoran: null,
    },
  ];

  const totals = calculateBankSampahCategoryTotal(sample);
  assert.equal(totals.totalBeratKg, 100);
  assert.equal(totals.totalSetoran, 10);
  assert.equal(totals.availableCount, 2);

  assert.equal(calculateCategoryShare(25, 100), 25);
  assert.equal(calculateCategoryShare(0, 100), 0);
  assert.equal(calculateCategoryShare(null, 100), null);
  assert.equal(calculateCategoryShare(25, 0), null);
  assert.equal(calculateCategoryShare(25, null), null);

  const allNull = calculateBankSampahCategoryTotal([sample[2]]);
  assert.equal(allNull.totalBeratKg, null);
  assert.equal(allNull.totalSetoran, null);

  const hasZeroKg = bankSampahMockDataset.daftarPeriode.some((p) =>
    p.kategori.some((k) => k.beratKg === 0),
  );
  const hasNullKg = bankSampahMockDataset.daftarPeriode.some((p) =>
    p.kategori.some((k) => k.beratKg === null),
  );
  assert.equal(hasZeroKg, true);
  assert.equal(hasNullKg, true);
});

test("clampPaginationPage menjepit halaman saat filter memperkecil jumlah baris", () => {
  assert.equal(clampPaginationPage(2, 12, 10), 2);
  assert.equal(clampPaginationPage(2, 3, 10), 1);
  assert.equal(clampPaginationPage(0, 12, 10), 1);
  assert.equal(clampPaginationPage(3, 0, 10), 1);
});

test("BR-01 & BR-09: dataset mock bebas field finansial dan identitas pribadi warga", () => {
  const serialized = JSON.stringify(bankSampahMockDataset).toLowerCase();
  const forbiddenKeys = [
    '"saldo"',
    '"harga"',
    '"rupiah"',
    '"nominal"',
    '"namawarga"',
    '"namanasabah"',
    '"alamat"',
    '"nik"',
    '"rekening"',
  ];
  for (const key of forbiddenKeys) {
    assert.equal(
      serialized.includes(key),
      false,
      `Dataset tidak boleh mengandung kunci terlarang ${key}`,
    );
  }
});
