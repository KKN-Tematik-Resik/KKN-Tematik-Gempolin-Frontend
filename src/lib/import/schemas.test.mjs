import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const s = await import("./schemas.ts");
const MB10 = 10 * 1024 * 1024;
const upload = (file, dataset_type = "gempolin_recap") => s.importUploadSchema.safeParse({ dataset_type, file });
const firstMessage = (r) => r.error.issues[0].message;

test("accepts exactly 10 MB xlsx", () => {
  assert.equal(upload(new File([new Uint8Array(MB10)], "rekap.xlsx")).success, true);
});

test("rejects 10 MB + 1 byte", () => {
  const r = upload(new File([new Uint8Array(MB10 + 1)], "rekap.xlsx"));
  assert.equal(firstMessage(r), "Ukuran berkas melebihi batas maksimal 10 MB.");
});

test("rejects .xls", () => {
  const r = upload(new File(["x"], "rekap.xls"));
  assert.equal(firstMessage(r), "Format berkas tidak didukung. Gunakan file Excel (.xlsx).");
});

test("rejects empty file", () => {
  const r = upload(new File([], "rekap.xlsx"));
  assert.equal(firstMessage(r), "Berkas kosong. Pilih file Excel (.xlsx) yang berisi data.");
});

test("rejects unknown dataset_type", () => {
  assert.equal(upload(new File(["x"], "rekap.xlsx"), "bank_sampah").success, false);
});

test("confirm schema requires booleans", () => {
  assert.equal(s.importConfirmSchema.safeParse({ acknowledge_warnings: true, accept_coverage_change: false }).success, true);
  assert.equal(s.importConfirmSchema.safeParse({ acknowledge_warnings: "yes", accept_coverage_change: false }).success, false);
  assert.equal(s.importConfirmSchema.safeParse({}).success, false);
});

test("issueMessage never shows backend text", () => {
  const text = s.issueMessage({
    id: 1,
    import_batch_id: 2,
    sheet_name: "Rekap",
    row_number: 3,
    column_name: "berat",
    severity: "error",
    issue_code: "unknown_code",
    message: "SQLSTATE[23000]: Integrity constraint violation",
  });
  assert.equal(text, "Isi sel ini belum sesuai dengan format template. Periksa kembali lalu unggah ulang.");
  assert.ok(!text.includes("SQLSTATE"));
});

test("batch schema accepts numeric strings and strips backend message", () => {
  const b = s.importBatchResponseSchema.parse({
    success: true,
    message: "Hasil validasi impor.",
    data: {
      id: "12",
      dataset_type: "gempolin_recap",
      status: "staged",
      valid_rows: "849",
      flagged_rows: "3",
      rejected_rows: "1",
      coverage_start: "2026-05-20",
      coverage_end: null,
      received_at: "2026-12-09T18:03:55+00:00",
      published_at: null,
      performed_by_username: "admin",
      issues: [],
    },
  });
  assert.equal(b.data.id, 12);
  assert.equal(b.data.valid_rows, 849);
  assert.equal(s.IMPORT_STATUS_LABEL.staged, "Menunggu konfirmasi");
  assert.equal(s.importStatusLabel("weird"), "Diproses");
  assert.equal(s.formatImportFileSize(MB10), "10.0 MB");
});

test("status committed dari backend tampil sebagai Terbit", () => {
  assert.equal(s.importStatusLabel("committed"), "Terbit");
  assert.equal(s.importStatusLabel("published"), "Terbit");
  assert.equal(s.isPublishedStatus("committed"), true);
  assert.equal(s.isPublishedStatus("published"), true);
  assert.equal(s.isPublishedStatus("staged"), false);
});

test("status duplicate (berkas sama dengan data aktif) punya label sendiri", () => {
  assert.equal(s.importStatusLabel("duplicate"), "Duplikat");
});
