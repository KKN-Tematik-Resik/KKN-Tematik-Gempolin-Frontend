export type DataSourceType = "gempolin" | "demografi";

export type QualityStatus = "lengkap" | "ditandai" | "kosong";

export interface DataSourceStatus {
  source: DataSourceType;
  name: string;
  sourceTypeLabel: string;
  status: "terkini" | "perlu_diperbarui" | "sinkronisasi_berjalan";
  dataPeriod: string;
  sourceUpdatedAt: string;
  lastImportAt: string;
  recordCount: number;
  syncResult: string;
  isOutdated: boolean;
}

// null = sumber tidak tersedia / belum ada impor (BR-07), berbeda dari 0 yang sah.
export interface OperationalMetrics {
  totalRequests: number | null;
  totalProcessedWeightKg: number | null;
  verifiedWeightKg: number | null;
  flaggedRowsCount: number | null;
  rejectedRowsCount: number | null;
  lastImportDate: string;
}

// true = endpoint gagal dimuat (galat API), berbeda dari data kosong/belum ada impor (NFR-22).
export interface AdminDashboardFailures {
  summary: boolean;
  sources: boolean;
  demography: boolean;
  gempolin: boolean;
}

// Struktur baris pemantauan RT mencakup Demografi dan Gempolin
export interface RtMonitoringRow {
  id: string;
  rw: string;
  rt: string;
  kodeWilayah: string;
  periode: string;
  totalRumah: number | null;
  totalKk: number | null;
  totalWarga: number | null;
  rumahMemilah: number | null;
  rumahMengolah: number | null;
  partisipasiMemilahPct: number | null;
  partisipasiMengolahPct: number | null;
  gempolinRequests: number | null;
  gempolinProcessedKg: number | null;
  statusKualitas: QualityStatus;
  catatanAnomali?: string;
  terakhirDiperbarui: string;
}

export interface AdminDashboardFilterState {
  periode: string;
  rw: string;
  rt: string;
  sumberData: string;
  statusKualitas: string;
  searchQuery: string;
}
