import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../../..");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(pathToFileURL(path.join(srcRoot, `${specifier.slice(2)}.ts`)).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { compareRows, getRowSearchText } = await import("./rt-monitoring-table-utils.ts");

const row = (overrides) => ({
  id: "x",
  rw: "RW 01",
  rt: "RT 01",
  kodeWilayah: "",
  periode: "2026-11",
  totalRumah: 120,
  totalKk: 1500,
  totalWarga: null,
  rumahMemilah: null,
  rumahMengolah: null,
  partisipasiMemilahPct: 85.5,
  partisipasiMengolahPct: null,
  gempolinRequests: 3,
  gempolinProcessedKg: 2020,
  statusKualitas: "ditandai",
  catatanAnomali: "Selisih Berat",
  terakhirDiperbarui: "",
  ...overrides,
});

test("getRowSearchText mencakup semua kolom dalam format tampilan", () => {
  const text = getRowSearchText(row({}));
  for (const q of ["rw 01", "rt 01", "120", "1.500", "85,5%", "2.020", "belum lengkap", "selisih"]) {
    assert.ok(text.includes(q), `harus memuat "${q}"`);
  }
});

test("compareRows mengurutkan RT secara numerik, asc dan desc", () => {
  const rows = [row({ rt: "RT 10" }), row({ rt: "RT 2" }), row({ rt: "RT 1" })];
  const asc = [...rows].sort((a, b) => compareRows(a, b, { key: "rt", dir: "asc" }));
  assert.deepEqual(asc.map((r) => r.rt), ["RT 1", "RT 2", "RT 10"]);
  const desc = [...rows].sort((a, b) => compareRows(a, b, { key: "rt", dir: "desc" }));
  assert.deepEqual(desc.map((r) => r.rt), ["RT 10", "RT 2", "RT 1"]);
});

test("compareRows menaruh null di akhir untuk asc maupun desc", () => {
  const rows = [row({ id: "a", totalKk: null }), row({ id: "b", totalKk: 5 }), row({ id: "c", totalKk: 9 })];
  for (const dir of ["asc", "desc"]) {
    const sorted = [...rows].sort((a, b) => compareRows(a, b, { key: "totalKk", dir }));
    assert.equal(sorted.at(-1).id, "a");
  }
});
