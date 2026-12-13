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
const { calculateParticipationRate } = await import("@/utils/calculations");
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
  assert.deepEqual(rw1.daftarRt[0].rumah, { terdata: 40, memilah: 27, mengolah: 3 });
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
  assert.deepEqual(ds.summary.rumah, { terdata: 100, memilah: 11, mengolah: 0 });
  assert.deepEqual(ds.daftarRw[0].rumah, { terdata: 100, memilah: 11, mengolah: 0 });
  assert.equal(calculateParticipationRate(ds.summary.rumah.memilah, ds.summary.rumah.terdata), 11);
});
