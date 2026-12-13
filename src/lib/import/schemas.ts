// Skema & label impor Excel (A-07). Dipakai klien (validasi awal) dan server action (validasi ulang).
import { z } from "zod";

export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024;
export const DATASET_TYPES = ["gempolin_recap", "demography_snapshot"] as const;
export type DatasetType = (typeof DATASET_TYPES)[number];

export const importUploadSchema = z.object({
  dataset_type: z.enum(DATASET_TYPES),
  file: z
    .instanceof(File, { message: "Pilih file Excel (.xlsx) terlebih dahulu." })
    .refine((f) => f.name.toLowerCase().endsWith(".xlsx"), {
      message: "Format berkas tidak didukung. Gunakan file Excel (.xlsx).",
      abort: true,
    })
    .refine((f) => f.size > 0, {
      message: "Berkas kosong. Pilih file Excel (.xlsx) yang berisi data.",
      abort: true,
    })
    .refine((f) => f.size <= MAX_IMPORT_FILE_BYTES, {
      message: "Ukuran berkas melebihi batas maksimal 10 MB.",
    }),
});

export const importConfirmSchema = z.object({
  acknowledge_warnings: z.boolean(),
  accept_coverage_change: z.boolean(),
});
export type ImportConfirmValues = z.infer<typeof importConfirmSchema>;

// Dokumentasi API menulis angka sebagai string di GET dan integer di confirm: terima keduanya.
const count = z.coerce.number().int().nonnegative();

export const importIssueSchema = z.object({
  id: z.coerce.number(),
  sheet_name: z.string(),
  row_number: z.coerce.number().nullable(),
  column_name: z.string().nullable(),
  severity: z.string(),
  issue_code: z.string(),
  // `message` backend sengaja tidak dideklarasikan → dibuang zod, tak pernah sampai ke UI.
});
export type ImportIssue = z.infer<typeof importIssueSchema>;

export const importBatchSchema = z.object({
  id: z.coerce.number().int(),
  dataset_type: z.string(),
  status: z.string(),
  valid_rows: count,
  flagged_rows: count,
  rejected_rows: count,
  coverage_start: z.string().nullable(),
  coverage_end: z.string().nullable(),
  received_at: z.string(),
  published_at: z.string().nullable(),
  performed_by_username: z.string().nullable(),
  issues: z.array(importIssueSchema),
});
export type ImportBatch = z.infer<typeof importBatchSchema>;

export const importBatchResponseSchema = z.object({ data: importBatchSchema });

export const IMPORT_STATUS_LABEL: Record<string, string> = {
  staged: "Menunggu konfirmasi",
  published: "Terbit",
  committed: "Terbit", // backend memakai committed untuk batch yang sudah aktif
  rejected: "Ditolak",
  duplicate: "Duplikat", // berkas identik dengan data aktif; backend tidak mengubah apa pun
  failed: "Gagal",
};
export const importStatusLabel = (status: string) => IMPORT_STATUS_LABEL[status] ?? "Diproses";
export const isPublishedStatus = (status: string) => status === "published" || status === "committed";

export const ISSUE_SEVERITY_LABEL: Record<string, string> = {
  warning: "Peringatan",
  error: "Ditolak",
};
export const issueSeverityLabel = (severity: string) => ISSUE_SEVERITY_LABEL[severity] ?? "Perlu dicek";

// A6: diisi per issue_code setelah daftar kode dari backend tersedia.
export const ISSUE_MESSAGES: Record<string, string> = {};
const ISSUE_FALLBACK =
  "Isi sel ini belum sesuai dengan format template. Periksa kembali lalu unggah ulang.";

export function issueMessage(issue: Pick<ImportIssue, "issue_code">): string {
  return ISSUE_MESSAGES[issue.issue_code] ?? ISSUE_FALLBACK;
}

export const COVERAGE_CONFLICT_MESSAGE =
  "Periode data pada berkas ini berbeda dengan data yang sedang tampil. Centang persetujuan di bawah jika ingin tetap mengganti.";

export function formatImportFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
