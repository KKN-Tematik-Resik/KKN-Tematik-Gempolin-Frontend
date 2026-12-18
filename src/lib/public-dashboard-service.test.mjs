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

const fixtureDir = path.resolve(srcRoot, "../tests/fixtures/api");
const fx = (name) => JSON.parse(fs.readFileSync(path.join(fixtureDir, name), "utf8"));

const s = await import("@/lib/api/report-schemas");
const { DEFAULT_PUBLIC_FILTER: D } = await import("@/lib/filters/public-filter");
const svc = await import("./public-dashboard-service.ts");

const summary = s.summaryResponseSchema.parse(fx("public-summary.json"));
const trend = s.gempolinTrendResponseSchema.parse(fx("public-gempolin-trend.json"));
const byRegion = s.gempolinByRegionResponseSchema.parse(fx("public-gempolin-by-region-level-rt.json"));
const regions = s.regionsResponseSchema.parse(fx("public-regions.json"));

test("maps real summary", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.equal(vm.gempolin.available, true);
  assert.equal(vm.gempolin.verifiedWeightKg, 23357.935);
  assert.equal(vm.gempolin.totalRequests, 849);
  assert.equal(vm.gempolin.processedRequests, 849);
  assert.equal(vm.gempolin.organikKg, 23357.935);
  assert.equal(vm.gempolin.nonOrganikKg, 0);
  assert.equal(vm.demografi.totalRumah, 2512);
  assert.equal(vm.hasAnyData, true);
  assert.equal(vm.scopeLabel, "Kelurahan Gempolsari");
});

test("indicator uses BR-05 formula", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.ok(Math.abs(vm.demografi.indicators.rumahMemilah.percentage - (2105 / 2512) * 100) < 0.001);
  assert.equal(vm.demografi.indicators.rumahMemilah.numerator, 2105);
});

test("zero denominator gives null not 0 (BR-07)", () => {
  const raw = fx("public-summary.json");
  const region = raw.data.demography_and_participation.regions[0];
  region.counts.houses_total = 0;
  region.indicators.houses_sorting = { numerator: 0, denominator: 0, percent: null, available: false };
  const vm = svc.buildPublicDashboard({ summary: s.summaryResponseSchema.parse(raw), trend, byRegion }, D);
  assert.equal(vm.demografi.indicators.rumahMemilah.percentage, null);
});

test("partial coverage marks stale", () => {
  const raw = fx("public-summary.json");
  raw.meta.sources.gempolin.coverage = { status: "partial" };
  const vm = svc.buildPublicDashboard({ summary: s.summaryResponseSchema.parse(raw), trend, byRegion }, D);
  assert.equal(vm.gempolin.meta.isStale, true);
});

test("422 input gives hasAnyData false", () => {
  const vm = svc.buildPublicDashboard({ summary: null, trend: null, byRegion: null }, D);
  assert.equal(vm.hasAnyData, false);
  assert.equal(vm.gempolin.available, false);
  assert.equal(vm.demografi.available, false);
});

test("processing method unavailable when API null", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.equal(vm.gempolin.processingMethodAvailable, false);
  assert.deepEqual(vm.gempolin.metodeBreakdown, []);
});

test("maps processing methods from /gempolin/processing-methods", () => {
  const processingMethods = s.gempolinProcessingMethodsResponseSchema.parse({
    success: true,
    message: "ok",
    data: {
      total_method_request_count: 15,
      unit: "request",
      methods: [
        { method: "komposter", label: "Metode: Komposter", request_count: 10, request_percent: 66.7 },
        { method: "loseda", label: "Metode: Loseda", request_count: 5, request_percent: 33.3 },
      ],
    },
    meta: { source: summary.meta.sources.gempolin },
  });
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion, processingMethods }, D);
  assert.equal(vm.gempolin.processingMethodAvailable, true);
  assert.deepEqual(vm.gempolin.metodeBreakdown, [
    { method: "Komposter", requestCount: 10 },
    { method: "Loseda", requestCount: 5 },
  ]);
});

test("trend points come from monthly series", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.equal(vm.gempolin.trendPoints.length, 7);
  assert.equal(vm.gempolin.trendPoints[0].key, "2026-05");
  assert.equal(vm.gempolin.trendPoints[0].label, "Mei 2026");
});

test("rt breakdown uses display labels", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.equal(vm.gempolin.rtBreakdown.length, 67);
  const first = vm.gempolin.rtBreakdown[0];
  assert.match(first.rw, /^RW \d{2}$/);
  assert.match(first.rt, /^RT \d{2}$/);
});

test("period label for semua uses data range", () => {
  const vm = svc.buildPublicDashboard({ summary, trend, byRegion }, D);
  assert.equal(vm.periodLabel, "Seluruh periode (20 Mei 2026 – 9 Nov 2026)");
  assert.match(vm.gempolin.meta.lastUpdatedWib, /WIB$/);
});

test("options from regions", () => {
  const o = svc.buildPublicOptions(regions, summary.meta.sources.gempolin);
  assert.equal(o.availableRws.length, 10);
  assert.equal(o.rtsByRw["01"][0], "01");
  assert.equal(o.latestDate, "2026-11-09");
});

test("buildPublicOptions lists every month and ISO week in the data range, newest first", () => {
  const o = svc.buildPublicOptions(regions, summary.meta.sources.gempolin);
  assert.deepEqual(
    o.availableMonths.map((m) => m.key),
    ["2026-11", "2026-10", "2026-09", "2026-08", "2026-07", "2026-06", "2026-05"],
  );
  assert.equal(o.availableMonths[0].label, "November 2026");
  assert.equal(o.availableWeeks.length, 26);
  assert.equal(o.availableWeeks[0].key, "2026-W46");
  assert.equal(o.availableWeeks.at(-1).key, "2026-W21");
  assert.match(o.availableWeeks[0].label, /^Minggu 46 \(/);
});

test("buildPublicOptions falls back to the latest month and week without a source range", () => {
  const o = svc.buildPublicOptions(regions, undefined);
  assert.equal(o.availableMonths.length, 1);
  assert.equal(o.availableWeeks.length, 1);
  assert.equal(o.availableMonths[0].key, o.latestDate.slice(0, 7));
});

test("defaultsForMode fills the period from the latest data date", () => {
  const o = svc.buildPublicOptions(regions, summary.meta.sources.gempolin);
  assert.equal(svc.defaultsForMode(D, "bulanan", o).selectedMonth, "2026-11");
  assert.equal(svc.defaultsForMode(D, "mingguan", o).selectedWeek, "2026-W46");
  assert.equal(svc.defaultsForMode(D, "harian", o).selectedDate, "2026-11-09");
  const k = svc.defaultsForMode(D, "kustom", o);
  assert.equal(k.startDate, "2026-11-01");
  assert.equal(k.endDate, "2026-11-09");
});
