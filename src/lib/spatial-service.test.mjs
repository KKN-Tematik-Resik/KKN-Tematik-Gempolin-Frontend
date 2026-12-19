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

const raw = JSON.parse(
  fs.readFileSync(path.resolve(srcRoot, "../tests/fixtures/api/public-participation-map.json"), "utf8"),
);
const { mapResponseSchema } = await import("@/lib/api/report-schemas");
const svc = await import("./spatial-service.ts");
const map = mapResponseSchema.parse(raw);
const records = svc.toParticipationRecords(map.data.regions);

test("maps API codes to geojson codes", () => {
  assert.equal(records[0].rt, "RT 001");
  assert.equal(records[0].rw, "RW 001");
  assert.deepEqual(records[0].indicators.rumah_memilah, { numerator: 27, denominator: 40 });
  assert.deepEqual(records[0].totals, { rumah: 40, kk: 43, warga: 141 });
  assert.equal(svc.toGeoCode("RT", "1"), "RT 001");
});

test("every region has a matching backend feature", () => {
  const fc = svc.toRtFeatureCollection(map.data.geojson);
  assert.equal(fc.features.length, 67);
  const ids = fc.features.map((f) => f.properties.OBJECTID);
  assert.equal(new Set(ids).size, 67);
  assert.equal(Math.min(...ids), 1);
  assert.equal(Math.max(...ids), 67);
  const featureKeys = new Set(fc.features.map((f) => `${f.properties.RW}|${f.properties.RT}`));
  const recordKeys = new Set(records.map((r) => `${r.rw}|${r.rt}`));
  assert.deepEqual(featureKeys, recordKeys);
});

test("feature properties match the map contract", () => {
  const f = svc.toRtFeatureCollection(map.data.geojson).features[0];
  assert.deepEqual(f.properties, { OBJECTID: 1, RT: "RT 001", RW: "RW 001" });
  assert.ok(["Polygon", "MultiPolygon"].includes(f.geometry.type));
});

test("class filter", () => {
  const list = svc.getSpatialParticipationList(records, { indicator: "rumah_mengolah", classes: [5] });
  assert.ok(list.length > 0);
  assert.ok(list.every((i) => i.participationClass === 5));
});

test("rw and search filters", () => {
  assert.deepEqual(svc.getRwList(records).slice(0, 2), ["RW 001", "RW 002"]);
  const rw = svc.getSpatialParticipationList(records, { indicator: "kk_memilah", rw: "RW 003" });
  assert.ok(rw.length > 0 && rw.every((i) => i.rw === "RW 003"));
});

test("partial RT and RW codes keep matching while typing leading zeros", () => {
  const search = (q) =>
    svc.getSpatialParticipationList(records, svc.parseSpatialFilters(new URLSearchParams({ q })));

  for (const prefix of ["RT", "RW"]) {
    const field = prefix.toLowerCase();
    for (const code of ["0", "00", "003"]) {
      const query = `${prefix} ${code}`;
      const matches = search(query);
      assert.ok(matches.some((item) => item[field] === `${prefix} 003`), query);
      assert.ok(matches.every((item) => item[field].startsWith(query)), query);
    }
    assert.deepEqual(search(`${prefix} 3`), search(`${prefix} 003`));
  }
});

test("zero denominator gives null class and percentage", () => {
  const zero = structuredClone(raw);
  zero.data.regions[0].indicators.houses_sorting = { numerator: 0, denominator: 0, percent: null, available: false };
  const recs = svc.toParticipationRecords(mapResponseSchema.parse(zero).data.regions);
  const item = svc.getSpatialParticipationList(recs, { indicator: "rumah_memilah" })[0];
  assert.equal(item.percentage, null);
  assert.equal(item.participationClass, null);
});

test("full report totals", () => {
  const r = svc.getRtFullReport(records, "RT 001", "RW 001");
  assert.equal(r.demographics.totalRumah, 40);
  assert.equal(r.demographics.totalKk, 43);
  assert.equal(r.indicators.length, 6);
  assert.equal(svc.getRtFullReport(records, "RT 999", "RW 001"), null);
});

test("only rt level regions become records", () => {
  const kel = structuredClone(raw.data.regions[0]);
  kel.region = { level: "kelurahan", label: "Kelurahan Gempolsari" };
  const recs = svc.toParticipationRecords(mapResponseSchema.parse({ ...raw, data: { ...raw.data, regions: [kel] } }).data.regions);
  assert.equal(recs.length, 0);
});

test("selected API indicator and classification apply only to the matching indicator", async () => {
  const { publicMapSchema } = await import("@/app/peta-partisipasi/map-response");
  const input = structuredClone(raw);
  const region = input.data.regions[0];
  region.selected_indicator = { numerator: 32, denominator: 40, percent: 80, available: true };
  region.classification.code = "very_high";
  region.classification.label = "PRIVATE";
  region.region.label = "PRIVATE";
  region.selected_indicator.name = "PRIVATE";
  const parsed = publicMapSchema.parse(input);
  const mapped = svc.toParticipationRecords(parsed.data.regions, parsed.meta);
  const item = svc.getSpatialParticipationList(mapped, { indicator: "rumah_memilah" })[0];
  assert.equal(item.percentage, 80);
  assert.equal(item.participationClass, 1);
  assert.match(item.statusLabel, /Sangat Tinggi/);
  assert.equal(JSON.stringify(mapped).includes("PRIVATE"), false);
  const other = svc.getSpatialParticipationList(mapped, { indicator: "rumah_mengolah" })[0];
  assert.equal(other.percentage, 7.5);
  assert.equal(other.participationClass, 5);
  const report = svc.getRtFullReport(mapped, item.rt, item.rw);
  assert.equal(report.indicators[0].percentage, item.percentage);
  assert.equal(report.indicators[0].participationClass, item.participationClass);
});

test("API class wins at rounding boundaries and unavailable indicators never become zero percent", () => {
  const input = structuredClone(raw);
  const row = input.data.regions[0];
  row.selected_indicator = { numerator: 79999, denominator: 100000, percent: 80, available: true };
  row.classification.code = "high";
  row.indicators.houses_processing.available = false;
  const mapped = svc.toParticipationRecords([row], input.meta);
  const [item] = svc.getSpatialParticipationList(mapped, { indicator: "rumah_memilah", classes: [2] });
  assert.equal(item.percentage, 80);
  assert.equal(item.participationClass, 2);
  const [missing] = svc.getSpatialParticipationList(mapped, { indicator: "rumah_mengolah" });
  assert.equal(missing.percentage, null);
  assert.equal(missing.participationClass, null);
  assert.equal(svc.toParticipationRecords([row], { ...input.meta, stats_available: false }).length, 0);
});

test("zero denominator overrides selected API class and malformed region codes never reach the map", () => {
  const input = structuredClone(raw);
  const row = input.data.regions[0];
  row.selected_indicator = { numerator: 0, denominator: 0, percent: 0, available: true };
  const mapped = svc.toParticipationRecords([row], input.meta);
  const [item] = svc.getSpatialParticipationList(mapped, { indicator: "rumah_memilah" });
  assert.equal(item.percentage, null);
  assert.equal(item.participationClass, null);
  row.region.rt = "PRIVATE";
  assert.deepEqual(svc.toParticipationRecords([row], input.meta), []);
  input.data.geojson.features[0].properties.region.rw = "PRIVATE";
  const geo = svc.toRtFeatureCollection(input.data.geojson);
  assert.equal(geo.features.length, 66);
  assert.equal(JSON.stringify(geo).includes("PRIVATE"), false);
});

test("URL filters support q, legacy search, padded region codes and combined classes", () => {
  const filters = svc.parseSpatialFilters(new URLSearchParams("rw=01&indikator=kk_memilah&kelas=1,2&q=RT+01"));
  const list = svc.getSpatialParticipationList(svc.toParticipationRecords(raw.data.regions, raw.meta), filters);
  assert.equal(list.length, 1);
  assert.equal(list[0].rt, "RT 001");
  assert.equal(list[0].rw, "RW 001");
  assert.equal(list[0].indicatorKey, "kk_memilah");
  assert.equal(list[0].percentage, 69.77);
  const legacy = svc.parseSpatialFilters(new URLSearchParams("rw=RW+001&search=RT+001&kelas=5"));
  assert.equal(legacy.search, "RT 001");
  assert.deepEqual(svc.getSpatialParticipationList(records, legacy), []);
  const invalid = svc.parseSpatialFilters(new URLSearchParams("kelas=8&indikator=invalid&q=RW+01&search=RT+002"));
  assert.equal(invalid.indicator, "rumah_memilah");
  assert.deepEqual(invalid.classes, [1, 2, 3, 4, 5]);
  assert.equal(invalid.search, "RW 01");
});
