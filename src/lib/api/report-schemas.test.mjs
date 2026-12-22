import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");
const fixtureDir = path.resolve(srcRoot, "../tests/fixtures/api");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const s = await import("./report-schemas.ts");
const fx = (name) => JSON.parse(fs.readFileSync(path.join(fixtureDir, name), "utf8"));

const FIXTURE_SCHEMAS = {
  "public-regions.json": s.regionsResponseSchema,
  "public-summary.json": s.summaryResponseSchema,
  "public-demography-participation.json": s.demographyResponseSchema,
  "public-demography-participation-level-rt.json": s.demographyResponseSchema,
  "public-gempolin-summary.json": s.gempolinSummaryResponseSchema,
  "public-gempolin-trend.json": s.gempolinTrendResponseSchema,
  "public-gempolin-trend-grain-daily-from-2026-11-01-to-2026-11-30.json": s.gempolinTrendResponseSchema,
  "public-gempolin-by-region.json": s.gempolinByRegionResponseSchema,
  "public-gempolin-by-region-level-rt.json": s.gempolinByRegionResponseSchema,
  "public-data-freshness.json": s.freshnessResponseSchema,
  "public-bank-sampah-summary.json": s.bankSampahResponseSchema,
  "public-participation-map.json": s.mapResponseSchema,
  "admin-sources-status.json": s.sourcesStatusResponseSchema,
  "admin-gempolin-compare.json": s.gempolinCompareResponseSchema,
};

test("every fixture parses with its schema", () => {
  for (const [file, schema] of Object.entries(FIXTURE_SCHEMAS)) {
    const result = schema.safeParse(fx(file));
    assert.ok(result.success, `${file}: ${JSON.stringify(result.error?.issues?.slice(0, 3))}`);
  }
});

test("kg strings become numbers", () => {
  const parsed = s.summaryResponseSchema.parse(fx("public-summary.json"));
  assert.equal(parsed.data.gempolin.verified_weight_kg, 23357.935);
  assert.equal(parsed.data.gempolin.composition[0].processed_weight_kg, 23349.945);
});

test("map geojson keeps only geometry and region code", () => {
  const raw = fx("public-participation-map.json");
  const parsed = s.mapResponseSchema.parse(raw);
  assert.equal(parsed.data.regions.length, 67);
  assert.equal(parsed.data.geojson.features.length, 67);
  const feature = parsed.data.geojson.features[0];
  assert.deepEqual(Object.keys(feature.properties), ["region"]);
  assert.deepEqual(Object.keys(feature.properties.region), ["rw", "rt"]);
  assert.ok(JSON.stringify(parsed).length < JSON.stringify(raw).length);
});

test("private fields are stripped (BR-01)", () => {
  const raw = fx("public-demography-participation-level-rt.json");
  raw.data.regions[0].nama_warga = "X";
  raw.data.regions[0].region.alamat = "Jl. Rahasia";
  const parsed = s.demographyResponseSchema.parse(raw);
  assert.equal("nama_warga" in parsed.data.regions[0], false);
  assert.equal("alamat" in parsed.data.regions[0].region, false);
});

test("null percent is allowed", () => {
  const value = { numerator: 0, denominator: 0, percent: null, available: false };
  assert.equal(s.indicatorValueSchema.parse(value).percent, null);
});

test("bank sampah null data parses", () => {
  assert.equal(s.bankSampahResponseSchema.parse(fx("public-bank-sampah-summary.json")).data, null);
});

test("invalid kg string is rejected", () => {
  assert.equal(s.kgNumber.safeParse("abc").success, false);
  assert.equal(s.kgNumber.parse("0.000"), 0);
});

test("gempolin composition accepts string or number weights, null percentage and null data", () => {
  const res = (data) => ({ success: true, message: "ok", data, meta: {} });
  const parsed = s.gempolinCompositionResponseSchema.parse(
    res({
      total_verified_weight_kg: "10.500",
      unit: "kg",
      items: [
        { waste_type: "Organik", verified_weight_kg: "10.500", percentage: 100, nama_warga: "X" },
        { waste_type: "Anorganik", verified_weight_kg: 0, percentage: null },
      ],
    }),
  );
  assert.deepEqual(parsed.data, {
    total_verified_weight_kg: 10.5,
    items: [
      { waste_type: "Organik", verified_weight_kg: 10.5, percentage: 100 },
      { waste_type: "Anorganik", verified_weight_kg: 0, percentage: null },
    ],
  });
  assert.equal(s.gempolinCompositionResponseSchema.parse(res(null)).data, null);
});

test("gempolin daily response accepts any data and meta shape", () => {
  const page = { current_page: 1, last_page: 2 };
  for (const data of [{ items: [{ processed_on: "2026-11-02" }] }, [{ rw: "01" }], { series: [] }, null]) {
    for (const meta of [page, [], null]) {
      const res = { success: true, message: "ok", data, meta };
      assert.equal(s.gempolinDailyResponseSchema.safeParse(res).success, true, JSON.stringify(res));
    }
  }
});

test("gempolin daily series accepts only dated totals without a region", () => {
  const { data } = fx("public-gempolin-trend-grain-daily-from-2026-11-01-to-2026-11-30.json");
  const check = (d) => s.gempolinDailySeriesDataSchema.safeParse(d).success;
  assert.equal(check(data), true);
  assert.equal(check({ items: [{ processed_on: "2026-11-02", rw: "01", rt: "01" }] }), false);
  assert.equal(check({ series: [{ ...data.series[0], period: "2026-11" }] }), false);
  assert.equal(check({ series: [{ ...data.series[0], rt: "01" }] }), false);
});
