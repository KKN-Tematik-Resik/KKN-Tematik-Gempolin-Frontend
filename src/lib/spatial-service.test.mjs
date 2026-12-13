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
