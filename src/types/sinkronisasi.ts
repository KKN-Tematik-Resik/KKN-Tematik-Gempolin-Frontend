// "mutakhir" = data aktif tersedia (label "Aktif"); belum ada ambang kemutakhiran sampai TBD-11 (BR-11).
export type SourceStatusType = "mutakhir" | "perlu_pembaruan" | "belum_terintegrasi";

export interface SourceStatusItem {
  id: string;
  namaSumber: string;
  kategori: string;
  frekuensi: string;
  periodeLaporan: string;
  waktuSumber: string;
  waktuImpor: string; // penerimaan data aktif (active.received_at)
  waktuTerbit?: string; // terbitnya data aktif (active.published_at)
  waktuUpayaTerakhir?: string; // upaya impor terakhir, bisa gagal (latest_attempt.received_at)
  status: SourceStatusType;
  keterangan: string;
  href?: string;
}

export interface SyncAuditLogItem {
  id: string;
  waktuImpor: string;
  namaBerkas: string | null; // null: belum dikirim API, tampil "—"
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
