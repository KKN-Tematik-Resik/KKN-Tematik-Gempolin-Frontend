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

test("empty or missing source list gives null counts, never the import_quality total", () => {
  const raw = fx("public-summary.json");
  raw.data.import_quality = { flagged_rows_latest_attempt_total: 43, rejected_rows_latest_attempt_total: 51 };
  const i = { ...input(), summary: s.summaryResponseSchema.parse(raw) };
  for (const data of [{ sources: [] }, null]) {
    const { metrics } = svc.buildAdminDashboard({ ...i, sources: { ...i.sources, data } });
    assert.equal(metrics.flaggedRowsCount, null);
    assert.equal(metrics.rejectedRowsCount, null);
  }
});

test("BR-07: gempolin source unavailable or data null gives null KPI, not 0 kg", () => {
  const raw = fx("public-summary.json");
  raw.meta.sources.gempolin.available = false;
  const off = svc.buildAdminDashboard({ ...input(), summary: s.summaryResponseSchema.parse(raw) }).metrics;
  const nul = fx("public-summary.json");
  nul.data.gempolin = null;
  const empty = svc.buildAdminDashboard({ ...input(), summary: s.summaryResponseSchema.parse(nul) }).metrics;
  for (const m of [off, empty]) {
    assert.equal(m.totalRequests, null);
    assert.equal(m.totalProcessedWeightKg, null);
    assert.equal(m.verifiedWeightKg, null);
  }
  const zero = fx("public-summary.json");
  Object.assign(zero.data.gempolin, { request_count: 0, processed_weight_kg: "0.000", verified_weight_kg: "0.000" });
  const z = svc.buildAdminDashboard({ ...input(), summary: s.summaryResponseSchema.parse(zero) }).metrics;
  assert.equal(z.totalProcessedWeightKg, 0);
  assert.equal(z.totalRequests, 0);
});

test("NFR-22: a failed endpoint (null) does not break the others", () => {
  const i = input();
  const { metrics, statuses, rows } = svc.buildAdminDashboard({ ...i, summary: null, demographyRt: null });
  assert.equal(metrics.totalRequests, null);
  assert.equal(statuses.length, 2);
  assert.ok(rows.length > 0); // baris Gempolin tetap tampil
  const none = svc.buildAdminDashboard({ summary: null, sources: null, demographyRt: null, gempolinRt: null });
  assert.equal(none.rows.length, 0);
  assert.equal(none.metrics.flaggedRowsCount, null);
});

test("indicator available:false gives null participation pct", () => {
  const i = input();
  i.demographyRt.data.regions[0].indicators.houses_sorting.available = false;
  const row = svc.buildAdminDashboard(i).rows[0];
  assert.equal(row.partisipasiMemilahPct, null);
  assert.notEqual(row.partisipasiMengolahPct, null);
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

const HOUSE_INDICATORS = ["houses_sorting", "houses_processing"];

test("BR-07: 67 RT with available=false give no aggregate %, counts stay", () => {
  const i = input();
  for (const r of i.demographyRt.data.regions)
    for (const k of HOUSE_INDICATORS) Object.assign(r.indicators[k], { available: false, percent: null });
  const { rows } = svc.buildAdminDashboard(i);
  const agg = svc.aggregateRumahParticipation(rows);
  assert.equal(agg.memilahPct, null);
  assert.equal(agg.mengolahPct, null);
  assert.equal(agg.totalRumah, i.demographyRt.data.regions.reduce((n, r) => n + r.counts.houses_total, 0));
});

test("BR-06: full coverage sums RT, partial coverage gives null", () => {
  const full = svc.aggregateRumahParticipation(svc.buildAdminDashboard(input()).rows);
  const regions = input().demographyRt.data.regions;
  const sum = (k) => regions.reduce((n, r) => n + r.counts[k], 0);
  assert.equal(full.memilahPct, (sum("houses_sorting") / sum("houses_total")) * 100);
  const i = input();
  Object.assign(i.demographyRt.data.regions[0].indicators.houses_sorting, { available: false, percent: null });
  const partial = svc.aggregateRumahParticipation(svc.buildAdminDashboard(i).rows);
  assert.equal(partial.memilahPct, null);
  assert.equal(partial.mengolahPct, full.mengolahPct);
});

test("NFR-22: failed endpoints are flagged, not treated as empty", () => {
  const ok = svc.buildAdminDashboard(input()).failed;
  assert.deepEqual(ok, { summary: false, sources: false, demography: false, gempolin: false });
  const down = svc.buildAdminDashboard({ ...input(), sources: null, demographyRt: null }).failed;
  assert.deepEqual(down, { summary: false, sources: true, demography: true, gempolin: false });
});
