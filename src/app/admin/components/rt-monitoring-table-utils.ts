import type { RtMonitoringRow } from "@/types/admin-dashboard";
import { formatPercentage } from "@/utils/calculations";

export type SortKey =
  | "rw"
  | "rt"
  | "totalRumah"
  | "totalKk"
  | "partisipasiMemilahPct"
  | "partisipasiMengolahPct"
  | "gempolinProcessedKg";

export interface SortState {
  key: SortKey;
  dir: "asc" | "desc";
}

export const QUALITY_LABEL: Record<RtMonitoringRow["statusKualitas"], string> = {
  lengkap: "Lengkap",
  ditandai: "Belum Lengkap",
  kosong: "Kosong",
};

/** Teks gabungan semua kolom tabel, dalam format yang sama dengan tampilan, untuk pencarian global. */
export function getRowSearchText(row: RtMonitoringRow): string {
  const pct = (value: number | null) => (value !== null ? formatPercentage(value) : "");
  return [
    row.rw,
    row.rt,
    row.totalRumah?.toLocaleString("id-ID"),
    row.totalKk?.toLocaleString("id-ID"),
    pct(row.partisipasiMemilahPct),
    pct(row.partisipasiMengolahPct),
    row.gempolinProcessedKg?.toLocaleString("id-ID"),
    QUALITY_LABEL[row.statusKualitas],
    row.catatanAnomali,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Pembanding untuk Array.sort; nilai null selalu di urutan akhir baik asc maupun desc. */
export function compareRows(
  a: RtMonitoringRow,
  b: RtMonitoringRow,
  { key, dir }: SortState,
): number {
  const x = a[key];
  const y = b[key];
  if (x === null || y === null) {
    if (x === y) return 0;
    return x === null ? 1 : -1;
  }
  const diff =
    typeof x === "string"
      ? x.localeCompare(String(y), "id", { numeric: true })
      : x - Number(y);
  return dir === "asc" ? diff : -diff;
}
