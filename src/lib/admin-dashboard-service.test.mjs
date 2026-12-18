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

test("import_quality is only used when no sources are listed", () => {
  const raw = fx("public-summary.json");
  raw.data.import_quality = {
    scope: "latest_attempt",
    flagged_rows_latest_attempt_total: 0,
    rejected_rows_latest_attempt_total: 7,
    failed_batches_latest_attempt_total: 1,
    rejected_batches_latest_attempt_total: 2,
    by_source: [{ code: "gempolin", flagged_rows: 0 }],
  };
  const i = { ...input(), summary: s.summaryResponseSchema.parse(raw) };
  i.sources.data.sources = [];
  for (const data of [i.sources.data, null]) {
    const { metrics } = svc.buildAdminDashboard({ ...i, sources: { ...i.sources, data } });
    assert.equal(metrics.flaggedRowsCount, 0);
    assert.equal(metrics.rejectedRowsCount, 7);
  }

  // Hanya bank sampah yang terdaftar → totalnya bisa milik bank sampah, jadi tidak dipakai
  i.sources.data.sources = input().sources.data.sources.filter((x) => x.code === "bank_sampah");
  assert.equal(svc.buildAdminDashboard(i).metrics.rejectedRowsCount, 0);
});

test("null or malformed import_quality does not break the dashboard", () => {
  for (const quality of [null, { flagged_rows_latest_attempt_total: "banyak" }]) {
    const raw = fx("public-summary.json");
    raw.data.import_quality = quality;
    const { metrics } = svc.buildAdminDashboard({ ...input(), summary: s.summaryResponseSchema.parse(raw) });
    assert.equal(metrics.flaggedRowsCount, 3);
    assert.equal(metrics.rejectedRowsCount, 1);
  }
});

test("RT only present in gempolin is kept with null demography", () => {
  const i = input();
  const [removed] = i.demographyRt.data.regions.splice(0, 1);
  i.gempolinRt.meta.source.received_at = "2026-12-10T18:00:00+00:00";
  const id = `${removed.region.rw}-${removed.region.rt}`;
  const g = i.gempolinRt.data.regions.find((r) => `${r.region.rw}-${r.region.rt}` === id);
  const { rows } = svc.buildAdminDashboard(i);
  assert.equal(rows.length, 67);
  assert.equal(new Set(rows.map((r) => r.id)).size, 67);
  const row = rows.find((r) => r.id === id);
  assert.equal(row.rw, `RW ${removed.region.rw}`);
  assert.equal(row.rt, `RT ${removed.region.rt}`);
  for (const key of [
    "totalRumah",
    "totalKk",
    "totalWarga",
    "rumahMemilah",
    "rumahMengolah",
    "partisipasiMemilahPct",
    "partisipasiMengolahPct",
  ]) {
    assert.equal(row[key], null, key);
  }
  assert.equal(row.gempolinRequests, g.request_count);
  assert.equal(row.gempolinProcessedKg, g.processed_weight_kg);
  assert.equal(row.statusKualitas, "kosong");
  assert.match(row.terakhirDiperbarui, /^11 Des 2026.*01\.00 WIB$/); // 18:00Z = 01:00 WIB esoknya (BR-04)
});

test("BR-07: real zero stays 0, in joined and gempolin-only rows", () => {
  const i = input();
  // RT 01 RW 02 di fixture: 0 permintaan, "0.000" kg
  const find = (rows) => rows.find((r) => r.id === "02-01");
  const joined = find(svc.buildAdminDashboard(i).rows);
  assert.equal(joined.gempolinRequests, 0);
  assert.equal(joined.gempolinProcessedKg, 0);
  i.demographyRt.data.regions = i.demographyRt.data.regions.filter(
    (r) => !(r.region.rw === "02" && r.region.rt === "01"),
  );
  const only = find(svc.buildAdminDashboard(i).rows);
  assert.equal(only.gempolinRequests, 0);
  assert.equal(only.gempolinProcessedKg, 0);
});

test("bank sampah never reaches KPI counts or lastImportDate", () => {
  const i = input();
  i.sources.data.sources.find((x) => x.code === "bank_sampah").latest_attempt = {
    batch_id: 99,
    status: "published",
    received_at: "2026-12-17T05:00:00+00:00", // lebih baru dari semua sumber lain
    valid_rows: 10,
    flagged_rows: 40,
    rejected_rows: 50,
    performed_by_username: "admin",
  };
  assert.match(svc.buildAdminDashboard(i).metrics.lastImportDate, /^10 Des 2026/);

  // /summary bisa diambil sebelum atau sesudah impor bank sampah tercatat di /sources/status.
  for (const [flagged, rejected] of [[43, 51], [3, 1], [0, 0]]) {
    const raw = fx("public-summary.json");
    raw.data.import_quality = {
      scope: "latest_attempt_per_source",
      flagged_rows_latest_attempt_total: flagged,
      rejected_rows_latest_attempt_total: rejected,
    };
    const { metrics } = svc.buildAdminDashboard({ ...i, summary: s.summaryResponseSchema.parse(raw) });
    assert.equal(metrics.flaggedRowsCount, 3);
    assert.equal(metrics.rejectedRowsCount, 1);
  }
});

test("union rows are sorted numerically by RW then RT", () => {
  const i = input();
  const all = svc.buildAdminDashboard(i).rows.map((r) => r.id);
  // 01-01 dan 04-10 hanya ada di Gempolin; sisanya dari demografi
  i.demographyRt.data.regions = i.demographyRt.data.regions.filter(
    ({ region }) => !["01-01", "04-10"].includes(`${region.rw}-${region.rt}`),
  );
  assert.deepEqual(svc.buildAdminDashboard(i).rows.map((r) => r.id), all);

  // Kode tanpa nol di depan: urutan string akan menaruh 10 sebelum 2
  const [a, b, c, d] = i.demographyRt.data.regions;
  i.demographyRt.data.regions = [a, b, c, d];
  [["10", "1"], ["2", "10"], ["2", "9"], ["1", "12"]].forEach(([rw, rt], n) =>
    Object.assign(i.demographyRt.data.regions[n].region, { rw, rt }),
  );
  i.gempolinRt.data.regions = [];
  assert.deepEqual(svc.buildAdminDashboard(i).rows.map((r) => r.id), ["1-12", "2-9", "2-10", "10-1"]);
});
