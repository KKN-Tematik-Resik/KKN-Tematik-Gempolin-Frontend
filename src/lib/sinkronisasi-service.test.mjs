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
  fs.readFileSync(path.resolve(srcRoot, "../tests/fixtures/api/admin-sources-status.json"), "utf8"),
);
const { sourcesStatusResponseSchema } = await import("@/lib/api/report-schemas");
const svc = await import("./sinkronisasi-service.ts");
const sources = sourcesStatusResponseSchema.parse(raw);

test("buildSinkronisasiDataset", () => {
  const ds = svc.buildSinkronisasiDataset(sources, "2026-12-13T03:00:00Z");
  // Bank Sampah (integration_mode "pending") tetap tampil, tetapi tidak dihitung perlu tindakan.
  assert.equal(ds.sources.length, 3);
  assert.match(ds.sources.find((x) => x.id === "bank_sampah").keterangan, /^Belum tersedia/);
  assert.equal(ds.stats.totalSumber, 2);
  assert.equal(ds.stats.sumberMutakhir, 2);
  assert.equal(ds.stats.sumberPerluPembaruan, 0);
  assert.equal(ds.stats.statusSistem, "normal");
  assert.equal(ds.logs.length, 2);
  assert.equal(ds.logs[0].status, "published");
  assert.equal(ds.logs[0].barisBerhasil, 849);
  assert.equal(ds.logs[0].barisDitolak, 1);
  assert.equal(ds.logs[0].namaBerkas, null); // API belum mengirim nama berkas → "—"
});

test("integrated source without active data still needs action", () => {
  const copy = structuredClone(raw);
  copy.data.sources[0].active.available = false;
  const ds = svc.buildSinkronisasiDataset(sourcesStatusResponseSchema.parse(copy), "2026-12-13T03:00:00Z");
  assert.equal(ds.stats.sumberPerluPembaruan, 1);
  assert.equal(ds.stats.statusSistem, "perlu_tindakan");
});

test("imports this month counted in WIB", () => {
  // 2026-12-09 & 2026-12-08 di Desember WIB
  assert.equal(svc.buildSinkronisasiDataset(sources, "2026-12-13T03:00:00Z").stats.totalImporBulanIni, 2);
  assert.equal(svc.buildSinkronisasiDataset(sources, "2027-01-02T03:00:00Z").stats.totalImporBulanIni, 0);
  // 2026-11-30T18:00Z = 1 Des 01:00 WIB
  assert.equal(svc.buildSinkronisasiDataset(sources, "2026-11-30T18:00:00Z").stats.totalImporBulanIni, 2);
});

test("filterAuditLogs and clampAuditPage moved as is", () => {
  const { logs } = svc.buildSinkronisasiDataset(sources, "2026-12-13T03:00:00Z");
  assert.equal(svc.filterAuditLogs(logs, { sourceFilter: "semua", statusFilter: "semua" }).length, 2);
  assert.equal(svc.filterAuditLogs(logs, { sourceFilter: "semua", statusFilter: "rejected" }).length, 0);
  assert.equal(svc.clampAuditPage(5, 2, 10), 1);
});

test("clampAuditPage menjepit nomor halaman secara aman untuk input normal, overflow, dan NaN", () => {
  assert.equal(svc.clampAuditPage(2, 12, 10), 2);
  assert.equal(svc.clampAuditPage(2, 4, 10), 1);
  assert.equal(svc.clampAuditPage(0, 12, 10), 1);
  assert.equal(svc.clampAuditPage(Number.NaN, 12, 10), 1);
  assert.equal(svc.clampAuditPage(3, 0, 10), 1);
});

test("filter Terbit juga mencakup status committed", () => {
  const logs = [{ sumberData: "A", status: "committed" }, { sumberData: "B", status: "rejected" }];
  assert.deepEqual(
    svc.filterAuditLogs(logs, { sourceFilter: "semua", statusFilter: "published" }).map((l) => l.status),
    ["committed"],
  );
});

test("BR-11: received, published and latest attempt stay separate; pending source is not integrated", () => {
  const copy = structuredClone(raw);
  Object.assign(copy.data.sources[0].active, {
    received_at: "2026-12-01T03:00:00+00:00",
    published_at: "2026-12-04T03:00:00+00:00",
  });
  Object.assign(copy.data.sources[0].latest_attempt, { received_at: "2026-12-15T03:00:00+00:00", status: "failed" });
  const ds = svc.buildSinkronisasiDataset(sourcesStatusResponseSchema.parse(copy), "2026-12-16T03:00:00Z");
  const gem = ds.sources.find((x) => x.id === "gempolin");
  assert.match(gem.waktuImpor, /^1 Des 2026/);
  assert.match(gem.waktuTerbit, /^4 Des 2026/);
  assert.match(gem.waktuUpayaTerakhir, /^15 Des 2026/);
  assert.equal(gem.status, "mutakhir"); // label "Aktif": data aktif tetap tersedia meski upaya terakhir gagal
  assert.equal(ds.sources.find((x) => x.id === "bank_sampah").status, "belum_terintegrasi");
});
