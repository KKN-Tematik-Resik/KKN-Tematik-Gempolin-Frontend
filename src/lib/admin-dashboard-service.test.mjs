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
const svc = await import("./admin-dashboard-service.ts");

const input = () => ({
  summary: s.summaryResponseSchema.parse(fx("public-summary.json")),
  sources: s.sourcesStatusResponseSchema.parse(fx("admin-sources-status.json")),
  demographyRt: s.demographyResponseSchema.parse(fx("public-demography-participation-level-rt.json")),
  gempolinRt: s.gempolinByRegionResponseSchema.parse(fx("public-gempolin-by-region-level-rt.json")),
});

test("metrics sum latest attempts of all sources", () => {
  const { metrics } = svc.buildAdminDashboard(input());
  assert.equal(metrics.flaggedRowsCount, 3);
  assert.equal(metrics.rejectedRowsCount, 1);
  assert.equal(metrics.totalRequests, 849);
  assert.equal(metrics.verifiedWeightKg, 23357.935);
  assert.equal(metrics.totalProcessedWeightKg, 23349.945);
  assert.match(metrics.lastImportDate, /WIB$/);
});

test("statuses skip bank sampah", () => {
  const { statuses } = svc.buildAdminDashboard(input());
  assert.equal(statuses.length, 2);
  assert.deepEqual(statuses.map((x) => x.source), ["gempolin", "demografi"]);
  assert.equal(statuses[0].status, "terkini");
  assert.equal(statuses[0].recordCount, 849);
  assert.equal(statuses[0].syncResult, "Terbit"); // label Indonesia, bukan status mentah backend
});

test("one row per demography RT", () => {
  const { rows } = svc.buildAdminDashboard(input());
  assert.equal(rows.length, 67);
  assert.match(rows[0].rw, /^RW \d{2}$/);
  assert.match(rows[0].rt, /^RT \d{2}$/);
});

test("RT without gempolin data has null gempolin fields", () => {
  const i = input();
  const first = i.demographyRt.data.regions[0].region;
  i.gempolinRt.data.regions = i.gempolinRt.data.regions.filter(
    (r) => !(r.region.rw === first.rw && r.region.rt === first.rt),
  );
  const row = svc.buildAdminDashboard(i).rows[0];
  assert.equal(row.gempolinRequests, null);
  assert.equal(row.gempolinProcessedKg, null);
});

test("quality status", () => {
  const i = input();
  i.demographyRt.data.regions[0].counts.houses_total = 0;
  i.demographyRt.data.regions[1].complete = false;
  const { rows } = svc.buildAdminDashboard(i);
  assert.equal(rows[0].statusKualitas, "kosong");
  assert.equal(rows[1].statusKualitas, "ditandai");
  assert.equal(rows[2].statusKualitas, "lengkap");
});

test("participation pct uses BR-05", () => {
  const row = svc.buildAdminDashboard(input()).rows[0];
  assert.equal(row.partisipasiMemilahPct, (row.rumahMemilah / row.totalRumah) * 100);
});
