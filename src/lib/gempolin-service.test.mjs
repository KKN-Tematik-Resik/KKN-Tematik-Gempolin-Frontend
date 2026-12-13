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
import fs from "node:fs";

const fx = (name) =>
  JSON.parse(fs.readFileSync(path.resolve(srcRoot, "../tests/fixtures/api", name), "utf8"));
const s = await import("@/lib/api/report-schemas");
const svc = await import("./gempolin-service.ts");

const input = (compare = null) => ({
  summary: s.gempolinSummaryResponseSchema.parse(fx("public-gempolin-summary.json")),
  monthly: s.gempolinTrendResponseSchema.parse(fx("public-gempolin-trend.json")),
  daily: s.gempolinTrendResponseSchema.parse(
    fx("public-gempolin-trend-grain-daily-from-2026-11-01-to-2026-11-30.json"),
  ),
  byRegion: s.gempolinByRegionResponseSchema.parse(fx("public-gempolin-by-region-level-rt.json")),
  compare,
});

test("totals from summary fixture", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.totals.verifiedKg, 23357.935);
  assert.equal(ds.totals.processedKg, 23349.945);
  assert.equal(ds.totals.requestCount, 849);
  assert.equal(ds.totals.missingProcessedCount, 0);
});

test("monthly series", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.monthly.length, 7);
  assert.equal(ds.monthly[0].periode, "2026-05");
  assert.equal(ds.monthly[0].label, "Mei 2026");
  assert.equal(ds.monthly[0].totalRequest, 14);
  assert.equal(ds.monthly[0].totalTerolah, 679.2);
});

test("daily from daily trend fixture", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.deepEqual(ds.daily[0], {
    tanggal: "2026-11-02",
    requestCount: 10,
    beratTerolah: 339.57,
    beratVerifikasi: 339.57,
  });
});

test("per RT rows", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.perRt.length, 67);
  const r = ds.perRt[0];
  assert.match(r.rwNama, /^RW \d{2}$/);
  assert.match(r.rtNama, /^RT \d{2}$/);
  // API belum mengirim komposisi per RT: kolom tetap ada, nilainya null ("—" di tabel).
  assert.equal(r.organikKg, null);
  assert.equal(r.anorganikKg, null);
  assert.equal(r.residuKg, null);
});

test("composition category mapping", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.composition.length, 1);
  assert.equal(ds.composition[0].jenis, "organik");
  assert.equal(ds.composition[0].persentase, 100);
});

test("no periode gives null comparison and full label", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.comparison, null);
  assert.equal(ds.periode, null);
  assert.ok(ds.periodeLabel.startsWith("Seluruh periode"));
});

test("periode and bandingkan give comparison", () => {
  const compare = s.gempolinCompareResponseSchema.parse(fx("admin-gempolin-compare.json"));
  const ds = svc.buildGempolinDataset(input(compare), "2026-11", "2026-10");
  assert.equal(ds.periodeLabel, "November 2026");
  assert.equal(ds.comparison.bandingkan, "2026-10");
  assert.equal(ds.comparison.other.requestCount, 700);
  assert.equal(ds.comparison.main.requestCount, 849);
});

test("parseGempolinParams validates months", () => {
  assert.deepEqual(svc.parseGempolinParams({ periode: "2026-11", bandingkan: "2026-10" }), {
    periode: "2026-11",
    bandingkan: "2026-10",
  });
  assert.deepEqual(svc.parseGempolinParams({ periode: "2026-13", bandingkan: "x" }), {
    periode: null,
    bandingkan: null,
  });
  // bandingkan tanpa periode tidak berarti
  assert.deepEqual(svc.parseGempolinParams({ bandingkan: "2026-10" }), { periode: null, bandingkan: null });
});
