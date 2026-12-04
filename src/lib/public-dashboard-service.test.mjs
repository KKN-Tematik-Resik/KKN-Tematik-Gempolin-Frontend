import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const {
  DEFAULT_PUBLIC_FILTER,
  queryPublicDashboardData,
  validatePublicDateRange,
} = await import("./public-dashboard-service.ts");

test("validatePublicDateRange rejects endDate earlier than startDate (FR-08)", () => {
  const invalid = validatePublicDateRange("2026-11-10", "2026-11-05");
  assert.equal(invalid.valid, false);
  assert.equal(
    invalid.error,
    "Tanggal akhir tidak boleh lebih awal daripada tanggal awal",
  );

  const valid = validatePublicDateRange("2026-11-01", "2026-11-10");
  assert.equal(valid.valid, true);
  assert.equal(valid.error, null);
});

test("queryPublicDashboardData computes aggregate indicators and FR-03/FR-05 metrics without personal data", () => {
  const vm = queryPublicDashboardData(DEFAULT_PUBLIC_FILTER);

  assert.equal(vm.hasAnyData, true);
  assert.equal(vm.demografi.available, true);
  assert.equal(vm.gempolin.available, true);

  assert.ok((vm.gempolin.totalRequests ?? 0) > 0);
  assert.ok((vm.gempolin.verifiedWeightKg ?? 0) > 0);
  assert.ok((vm.gempolin.processedRequests ?? 0) > 0);

  // FR-05: Komposisi & Metode & RT
  assert.equal(
    (vm.gempolin.organikKg ?? 0) + (vm.gempolin.nonOrganikKg ?? 0),
    vm.gempolin.verifiedWeightKg,
  );
  assert.equal(vm.gempolin.metodeBreakdown.length, 4);
  assert.equal(vm.gempolin.rtBreakdown.length, 66);

  // FR-11 / BR-01: pastikan tidak ada field pribadi atau internal
  const serialized = JSON.stringify(vm);
  assert.equal(serialized.includes("namaWarga"), false);
  assert.equal(serialized.includes("alamat"), false);
  assert.equal(serialized.includes("flaggedRows"), false);
});

test("queryPublicDashboardData handles zero denominator (BR-07) and empty filter combination (FR-09)", () => {
  // rw08-rt06 memiliki totalRumah: 0, totalKk: 0, totalWarga: 0
  const zeroRt = queryPublicDashboardData({
    ...DEFAULT_PUBLIC_FILTER,
    rw: "RW 08",
    rt: "RT 06",
  });

  assert.equal(zeroRt.demografi.available, true);
  assert.equal(zeroRt.demografi.indicators.rumahMemilah.percentage, null);
  assert.equal(zeroRt.demografi.indicators.kkMengolah.percentage, null);
  assert.equal(zeroRt.gempolin.verifiedWeightKg, 0);

  // Periode tanpa data sama sekali -> hasAnyData false & null pada blok
  const emptyPeriod = queryPublicDashboardData({
    ...DEFAULT_PUBLIC_FILTER,
    periodMode: "harian",
    selectedDate: "2025-01-01",
  });

  assert.equal(emptyPeriod.hasAnyData, false);
  assert.equal(emptyPeriod.demografi.available, false);
  assert.equal(emptyPeriod.gempolin.available, false);
  assert.equal(emptyPeriod.gempolin.verifiedWeightKg, null);
});

test("queryPublicDashboardData supports harian, mingguan, and kustom period modes (FR-06)", () => {
  const daily = queryPublicDashboardData({
    ...DEFAULT_PUBLIC_FILTER,
    periodMode: "harian",
    selectedDate: "2026-11-10",
  });
  assert.equal(daily.gempolin.available, true);
  assert.equal(daily.gempolin.trendPoints.length, 1);

  const weekly = queryPublicDashboardData({
    ...DEFAULT_PUBLIC_FILTER,
    periodMode: "mingguan",
    selectedWeek: "2026-W45",
  });
  assert.equal(weekly.gempolin.available, true);
  assert.equal(weekly.gempolin.trendPoints.length, 7);

  const custom = queryPublicDashboardData({
    ...DEFAULT_PUBLIC_FILTER,
    periodMode: "kustom",
    startDate: "2026-11-08",
    endDate: "2026-11-10",
  });
  assert.equal(custom.gempolin.available, true);
  assert.equal(custom.gempolin.trendPoints.length, 3);
});
