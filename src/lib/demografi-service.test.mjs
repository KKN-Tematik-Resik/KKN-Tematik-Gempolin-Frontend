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
const { mapResponseSchema, sourcesStatusResponseSchema } = await import("@/lib/api/report-schemas");
const { calculateParticipationRate } = await import("@/utils/calculations");
const { ApiError } = await import("@/lib/api/client");
const svc = await import("./demografi-service.ts");
const map = mapResponseSchema.parse(raw);

test("groups RT under RW", () => {
  const ds = svc.buildDemografiDataset(map.data.regions, map.meta.source);
  assert.equal(ds.daftarRw.length, 10);
  assert.equal(ds.daftarRw.reduce((n, rw) => n + rw.daftarRt.length, 0), 67);
  const rw1 = ds.daftarRw[0];
  assert.equal(rw1.id, "rw-01");
  assert.equal(rw1.kodeRw, "RW 01");
  assert.equal(rw1.daftarRt[0].id, "rw-01-rt-01");
  assert.equal(rw1.daftarRt[0].kodeRt, "RT 01");
  assert.deepEqual(rw1.daftarRt[0].rumah, { terdata: 40, memilah: 27, mengolah: 3, memilahAvailable: true, mengolahAvailable: true });
  // received_at 2026-12-09T18:03:55Z = 10 Des 2026 01:03 WIB
  assert.equal(ds.label, "Snapshot terbaru · diterima 10 Des 2026");
});

test("BR-06 sums not averages", () => {
  const rt = (rtCode, total, sorting) => {
    const r = structuredClone(raw.data.regions[0]);
    r.region = { level: "rt", rw: "01", rt: rtCode, label: `RT ${rtCode} RW 01` };
    r.counts.houses_total = total;
    r.counts.houses_sorting = sorting;
    r.counts.houses_processing = 0;
    return r;
  };
  const regions = mapResponseSchema.parse({ ...raw, data: { regions: [rt("01", 20, 10), rt("02", 80, 1)] } }).data.regions;
  const ds = svc.buildDemografiDataset(regions, map.meta.source);
  assert.deepEqual(ds.summary.rumah, { terdata: 100, memilah: 11, mengolah: 0, memilahAvailable: true, mengolahAvailable: true });
  assert.deepEqual(ds.daftarRw[0].rumah, { terdata: 100, memilah: 11, mengolah: 0, memilahAvailable: true, mengolahAvailable: true });
  assert.equal(calculateParticipationRate(ds.summary.rumah.memilah, ds.summary.rumah.terdata), 11);
});

const { calculateMetricsRate } = await import("@/utils/calculations");
const INDICATORS = [
  "houses_sorting", "houses_processing", "households_sorting",
  "households_processing", "residents_sorting", "residents_processing",
];

test("BR-07: 67 RT with available=false keep counts but give no percentage anywhere", () => {
  const copy = structuredClone(raw);
  for (const r of copy.data.regions)
    for (const k of INDICATORS) Object.assign(r.indicators[k], { available: false, percent: null });
  const ds = svc.buildDemografiDataset(mapResponseSchema.parse(copy).data.regions, map.meta.source);
  assert.equal(ds.summary.rumah.terdata, map.data.regions.reduce((n, r) => n + r.counts.houses_total, 0));
  for (const m of [ds.summary, ds.daftarRw[0], ds.daftarRw[0].daftarRt[0]])
    for (const obj of ["rumah", "kk", "warga"])
      for (const act of ["memilah", "mengolah"]) assert.equal(calculateMetricsRate(m[obj], act), null);
});

test("BR-06 partial coverage: one unavailable RT makes the RW/kelurahan indicator unavailable", () => {
  const copy = structuredClone(raw);
  const off = copy.data.regions[0]; // RT 01 RW 01
  Object.assign(off.indicators.houses_sorting, { available: false, percent: null });
  const ds = svc.buildDemografiDataset(mapResponseSchema.parse(copy).data.regions, map.meta.source);
  const [rw1, rw2] = ds.daftarRw;
  assert.equal(calculateMetricsRate(rw1.daftarRt[0].rumah, "memilah"), null);
  assert.equal(calculateMetricsRate(rw1.rumah, "memilah"), null);
  assert.equal(calculateMetricsRate(ds.summary.rumah, "memilah"), null);
  // Indikator lain dan RW lain tetap Σ pembilang / Σ penyebut.
  assert.equal(calculateMetricsRate(rw1.rumah, "mengolah"), calculateParticipationRate(rw1.rumah.mengolah, rw1.rumah.terdata));
  assert.notEqual(calculateMetricsRate(rw2.rumah, "memilah"), null);
  assert.equal(rw1.rumah.memilah, rw1.daftarRt.slice(1).reduce((n, rt) => n + rt.rumah.memilah, 0));
});

test("unavailable indicator on an RT with 0 houses does not block the aggregate", () => {
  const copy = structuredClone(raw);
  const empty = copy.data.regions[0];
  Object.assign(empty.counts, { houses_total: 0, houses_sorting: 0, houses_processing: 0 });
  Object.assign(empty.indicators.houses_sorting, { numerator: 0, denominator: 0, available: false, percent: null });
  const ds = svc.buildDemografiDataset(mapResponseSchema.parse(copy).data.regions, map.meta.source);
  assert.notEqual(calculateMetricsRate(ds.daftarRw[0].rumah, "memilah"), null);
});

const sourcesRaw = () =>
  JSON.parse(
    fs.readFileSync(path.resolve(srcRoot, "../tests/fixtures/api/admin-sources-status.json"), "utf8"),
  );
const sourceStatus = (payload) => svc.buildDemografiSourceStatus(sourcesStatusResponseSchema.parse(payload));

test("source status maps demography_snapshot in WIB", () => {
  const payload = sourcesRaw();
  payload.data.sources[1].active.source_updated_at = "2026-12-08T17:30:00+00:00";
  const item = sourceStatus(payload);
  assert.equal(item.id, "demography");
  assert.equal(item.namaSumber, "Demografi & Partisipasi");
  assert.equal(item.periodeLaporan, "20 Mei 2026 – 9 Nov 2026");
  assert.match(item.waktuSumber, /^9 Des 2026.*00\.30 WIB$/);
  assert.match(item.waktuImpor, /^10 Des 2026.*01\.03 WIB$/);
  assert.equal(item.status, "mutakhir");
  assert.equal(item.keterangan, "Impor terakhir: Terbit · 67 baris valid.");
});

test("source status: snapshot without period, unknown source time, unavailable", () => {
  const payload = sourcesRaw();
  Object.assign(payload.data.sources[1].active, { period_start: null, period_end: null });
  const snapshot = sourceStatus(payload);
  assert.equal(snapshot.periodeLaporan, "Snapshot terbaru");
  assert.equal(snapshot.waktuSumber, "Tidak diketahui");

  payload.data.sources[1].active.available = false;
  const inactive = sourceStatus(payload);
  assert.equal(inactive.status, "perlu_pembaruan");
  assert.equal(inactive.periodeLaporan, "Data tidak tersedia");
});

test("source status falls back when demography is missing", () => {
  const payload = sourcesRaw();
  payload.data.sources = payload.data.sources.filter((x) => x.code !== "demography");
  for (const p of [payload, { ...payload, data: null }]) {
    const item = sourceStatus(p);
    assert.equal(item.id, "demography");
    assert.equal(item.status, "perlu_pembaruan");
    assert.equal(item.periodeLaporan, "Data tidak tersedia");
    assert.equal(item.waktuSumber, "Tidak diketahui");
    assert.equal(item.waktuImpor, "—");
    assert.equal(item.keterangan, "Belum ada data aktif dari sumber ini.");
  }
});

test("completeness counts complete RTs only", () => {
  const regions = structuredClone(map.data.regions);
  regions.forEach((r) => (r.complete = true));
  regions[0].complete = false;
  const rw = structuredClone(regions[1]);
  rw.region.level = "rw";
  assert.deepEqual(svc.buildDemografiCompleteness([...regions, rw]), {
    completeCount: 66,
    incompleteCount: 1,
    totalCount: 67,
  });
  assert.deepEqual(svc.buildDemografiCompleteness([]), { completeCount: 0, incompleteCount: 0, totalCount: 0 });
});

test("completeness matches the RT rows of the table", () => {
  const regions = structuredClone(map.data.regions);
  delete regions[0].region.rw;
  regions[1].region.rt = "";
  const rowCount = svc
    .buildDemografiDataset(regions, map.meta.source)
    .daftarRw.reduce((n, rw) => n + rw.daftarRt.length, 0);
  assert.equal(rowCount, 65);
  assert.equal(svc.buildDemografiCompleteness(regions).totalCount, rowCount);
});

test("sources failure becomes null except 401", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const error of [new ApiError("http", 503, "x"), new ApiError("timeout", 0, "x")]) {
    assert.equal(await svc.nullUnless401(Promise.reject(error)), null);
  }
  await assert.rejects(svc.nullUnless401(Promise.reject(new ApiError("http", 401, "x"))), { status: 401 });
  assert.equal(await svc.nullUnless401(Promise.resolve(5)), 5);
});

test("source status uses map metadata when sources are unavailable", () => {
  const item = svc.buildDemografiSourceStatus(null, map.meta.source);
  assert.equal(item.status, "mutakhir");
  assert.equal(item.periodeLaporan, "Snapshot terbaru");
  assert.match(item.waktuImpor, /^10 Des 2026.*01\.03 WIB$/);
  assert.equal(item.keterangan, "Data aktif dan tampil di dashboard.");
  assert.equal(svc.buildDemografiSourceStatus(null).status, "perlu_pembaruan");
});
