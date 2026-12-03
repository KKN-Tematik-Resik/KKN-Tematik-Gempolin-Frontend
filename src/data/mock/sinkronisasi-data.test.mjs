import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateSyncSummaryStats,
  clampAuditPage,
  filterAuditLogs,
  sinkronisasiMockDataset,
} from "./sinkronisasi-data.ts";

test("sinkronisasiMockDataset mencakup 3 sumber (termasuk Bank Sampah) dan 12 riwayat audit konsisten", () => {
  const { sources, logs, stats } = sinkronisasiMockDataset;

  assert.equal(sources.length, 3);
  assert.equal(logs.length, 12);

  const sourceNames = sources.map((s) => s.namaSumber);
  assert.equal(sourceNames.includes("Rekap Pengolahan Gempolin"), true);
  assert.equal(sourceNames.includes("Demografi & Partisipasi Warga"), true);
  assert.equal(sourceNames.includes("Informasi Bank Sampah"), true);

  // BR-11: Setiap sumber wajib memiliki 3 waktu terpisah yang terisi
  for (const source of sources) {
    assert.ok(source.periodeLaporan.trim().length > 0);
    assert.ok(source.waktuSumber.trim().length > 0);
    assert.ok(source.waktuImpor.trim().length > 0);
  }

  // Minimal 1 sumber berstatus perlu_pembaruan agar penanda keterlambatan terlihat
  assert.ok(sources.some((s) => s.status === "perlu_pembaruan"));

  // Ringkasan KPI konsisten dengan sumber & log
  const recomputed = calculateSyncSummaryStats(sources, logs);
  assert.deepEqual(stats, recomputed);
  assert.equal(stats.totalSumber, 3);
  assert.equal(stats.statusSistem, "perlu_tindakan");
});

test("calculateSyncSummaryStats menghasilkan status normal saat seluruh sumber mutakhir", () => {
  const allMutakhir = sinkronisasiMockDataset.sources.map((s) => ({
    ...s,
    status: "mutakhir",
  }));
  const stats = calculateSyncSummaryStats(
    allMutakhir,
    sinkronisasiMockDataset.logs,
  );
  assert.equal(stats.statusSistem, "normal");
  assert.equal(stats.sumberMutakhir, 3);
  assert.equal(stats.sumberPerluPembaruan, 0);
});

test("filterAuditLogs menyaring berdasarkan sumber data dan status transaksi", () => {
  const { logs } = sinkronisasiMockDataset;

  assert.equal(
    filterAuditLogs(logs, { sourceFilter: "semua", statusFilter: "semua" })
      .length,
    logs.length,
  );

  const onlyBankSampah = filterAuditLogs(logs, {
    sourceFilter: "Informasi Bank Sampah",
    statusFilter: "semua",
  });
  assert.ok(onlyBankSampah.length >= 2);
  assert.equal(
    onlyBankSampah.every((l) => l.sumberData === "Informasi Bank Sampah"),
    true,
  );

  const onlyRollback = filterAuditLogs(logs, {
    sourceFilter: "semua",
    statusFilter: "rollback",
  });
  assert.ok(onlyRollback.length >= 2);
  assert.equal(
    onlyRollback.every((l) => l.status === "rollback"),
    true,
  );

  const combined = filterAuditLogs(logs, {
    sourceFilter: "Demografi & Partisipasi Warga",
    statusFilter: "rollback",
  });
  assert.ok(combined.length >= 1);
  assert.equal(
    combined.every(
      (l) =>
        l.sumberData === "Demografi & Partisipasi Warga" &&
        l.status === "rollback",
    ),
    true,
  );
});

test("clampAuditPage menjepit nomor halaman secara aman untuk input normal, overflow, dan NaN", () => {
  assert.equal(clampAuditPage(2, 12, 10), 2);
  assert.equal(clampAuditPage(2, 4, 10), 1);
  assert.equal(clampAuditPage(0, 12, 10), 1);
  assert.equal(clampAuditPage(Number.NaN, 12, 10), 1);
  assert.equal(clampAuditPage(3, 0, 10), 1);
});
