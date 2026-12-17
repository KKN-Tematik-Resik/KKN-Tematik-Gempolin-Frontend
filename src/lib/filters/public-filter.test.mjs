import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const f = await import("./public-filter.ts");
const { DEFAULT_PUBLIC_FILTER: D } = f;

test("defaults when URL is empty", () => {
  assert.deepEqual(f.parsePublicFilter({}), D);
  assert.equal(D.periodMode, "semua");
  assert.equal(D.rw, "all");
  assert.equal(D.objek, "rumah");
  assert.equal(D.aktivitas, "memilah");
});

test("invalid fields fall back per field", () => {
  const r = f.parsePublicFilter({ rw: "abc", objek: "kk", aktivitas: "terbang" });
  assert.equal(r.rw, "all");
  assert.equal(r.objek, "kk");
  assert.equal(r.aktivitas, "memilah");
});

test("valid URL is read", () => {
  const r = f.parsePublicFilter({ mode: "bulanan", periode: "2026-11", rw: "03", rt: "02" });
  assert.equal(r.periodMode, "bulanan");
  assert.equal(r.selectedMonth, "2026-11");
  assert.equal(r.rw, "03");
  assert.equal(r.rt, "02");
});

test("mode without its date falls back to semua", () => {
  assert.equal(f.parsePublicFilter({ mode: "harian" }).periodMode, "semua");
  assert.equal(f.parsePublicFilter({ mode: "bulanan", periode: "2026-13" }).periodMode, "semua");
});

test("reversed custom range falls back to semua", () => {
  const r = f.parsePublicFilter({ mode: "kustom", dari: "2026-11-10", sampai: "2026-11-05" });
  assert.equal(r.periodMode, "semua");
});

test("array params use the first value", () => {
  assert.equal(f.parsePublicFilter({ rw: ["04", "05"] }).rw, "04");
});

test("toApiPeriod", () => {
  const base = { ...D };
  assert.deepEqual(f.toApiPeriod({ ...base, periodMode: "harian", selectedDate: "2026-11-03" }), {
    from: "2026-11-03",
    to: "2026-11-03",
    grain: "daily",
  });
  assert.deepEqual(f.toApiPeriod({ ...base, periodMode: "mingguan", selectedWeek: "2026-W45" }), {
    from: "2026-11-02",
    to: "2026-11-08",
    grain: "daily",
  });
  assert.deepEqual(f.toApiPeriod({ ...base, periodMode: "bulanan", selectedMonth: "2026-02" }), {
    from: "2026-02-01",
    to: "2026-02-28",
    grain: "monthly",
  });
  assert.equal(f.toApiPeriod({ ...base, periodMode: "bulanan", selectedMonth: "2028-02" }).to, "2028-02-29");
  assert.deepEqual(
    f.toApiPeriod({ ...base, periodMode: "kustom", startDate: "2026-10-01", endDate: "2026-10-15" }),
    { from: "2026-10-01", to: "2026-10-15", grain: "daily" },
  );
  assert.deepEqual(f.toApiPeriod(base), { grain: "monthly" });
});

test("ISO week 1 can start in the previous year", () => {
  assert.deepEqual(
    f.toApiPeriod({ ...D, periodMode: "mingguan", selectedWeek: "2026-W01" }),
    { from: "2025-12-29", to: "2026-01-04", grain: "daily" },
  );
});

test("trendWindow", () => {
  assert.deepEqual(f.trendWindow({ ...D, periodMode: "bulanan", selectedMonth: "2026-11" }), {
    from: "2026-06-01",
    to: "2026-11-30",
  });
  assert.deepEqual(f.trendWindow({ ...D, periodMode: "bulanan", selectedMonth: "2026-03" }), {
    from: "2025-10-01",
    to: "2026-03-31",
  });
  assert.deepEqual(f.trendWindow(D), {});
});

test("validatePublicDateRange keeps existing messages (FR-08)", () => {
  const invalid = f.validatePublicDateRange("2026-11-10", "2026-11-05");
  assert.equal(invalid.valid, false);
  assert.equal(invalid.error, "Tanggal akhir tidak boleh lebih awal daripada tanggal awal");
  const empty = f.validatePublicDateRange("", "2026-11-05");
  assert.equal(empty.error, "Tanggal awal dan tanggal akhir harus diisi");
  const valid = f.validatePublicDateRange("2026-11-01", "2026-11-10");
  assert.equal(valid.valid, true);
  assert.equal(valid.error, null);
});

test("toFilterQuery drops defaults", () => {
  assert.deepEqual(f.toFilterQuery(D), {});
  assert.deepEqual(f.toFilterQuery({ ...D, periodMode: "bulanan", selectedMonth: "2026-11", rw: "03" }), {
    mode: "bulanan",
    periode: "2026-11",
    rw: "03",
  });
});
