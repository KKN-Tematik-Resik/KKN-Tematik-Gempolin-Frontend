export type SourceStatusType = "mutakhir" | "perlu_pembaruan";

export interface SourceStatusItem {
  id: string;
  namaSumber: string;
  kategori: string;
  frekuensi: string;
  periodeLaporan: string;
  waktuSumber: string;
  waktuImpor: string;
  status: SourceStatusType;
  keterangan: string;
  href?: string;
}

export interface SyncAuditLogItem {
  id: string;
  waktuImpor: string;
  sumberData: string;
  adminPelaksana: string;
  barisBerhasil: number;
  barisDitolak: number;
  status: string; // status batch API, dirender lewat importStatusLabel
  catatan: string;
}

export interface SyncSummaryStats {
  statusSistem: "normal" | "perlu_tindakan";
  totalSumber: number;
  sumberMutakhir: number;
  sumberPerluPembaruan: number;
  totalImporBulanIni: number;
}

export interface SinkronisasiDataset {
  stats: SyncSummaryStats;
  sources: SourceStatusItem[];
  logs: SyncAuditLogItem[];
}
