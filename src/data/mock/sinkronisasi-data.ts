import type {
  AuditStatusType,
  SinkronisasiDataset,
  SourceStatusItem,
  SyncAuditLogItem,
  SyncSummaryStats,
} from "@/types/sinkronisasi";

export interface AuditLogFilterOptions {
  sourceFilter: string;
  statusFilter: "semua" | AuditStatusType;
}

/**
 * Menghitung ringkasan status kemutakhiran secara derivatif dari daftar sumber dan audit log.
 */
export function calculateSyncSummaryStats(
  sources: SourceStatusItem[],
  logs: SyncAuditLogItem[],
): SyncSummaryStats {
  const totalSumber = sources.length;
  const sumberMutakhir = sources.filter(
    (item) => item.status === "mutakhir",
  ).length;
  const sumberPerluPembaruan = sources.filter(
    (item) => item.status === "perlu_pembaruan",
  ).length;

  return {
    statusSistem: sumberPerluPembaruan > 0 ? "perlu_tindakan" : "normal",
    totalSumber,
    sumberMutakhir,
    sumberPerluPembaruan,
    totalImporBulanIni: logs.length,
  };
}

/**
 * Menyaring daftar riwayat impor & audit log berdasarkan sumber data dan status transaksi.
 */
export function filterAuditLogs(
  logs: SyncAuditLogItem[],
  { sourceFilter, statusFilter }: AuditLogFilterOptions,
): SyncAuditLogItem[] {
  return logs.filter((item) => {
    const matchesSource =
      sourceFilter === "semua" || item.sumberData === sourceFilter;
    const matchesStatus =
      statusFilter === "semua" || item.status === statusFilter;
    return matchesSource && matchesStatus;
  });
}

/**
 * Menjepit nomor halaman paginasi agar selalu berada dalam rentang valid (1..totalPages).
 */
export function clampAuditPage(
  requestedPage: number,
  totalItems: number,
  pageSize: number,
): number {
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1 ? Math.trunc(pageSize) : 10;
  const safeTotal =
    Number.isFinite(totalItems) && totalItems > 0 ? Math.trunc(totalItems) : 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const safeRequested = Number.isFinite(requestedPage)
    ? Math.trunc(requestedPage)
    : 1;

  return Math.min(Math.max(1, safeRequested), totalPages);
}

// BR-11: Pemisahan 3 waktu (Periode Laporan, Waktu Sumber, Waktu Impor) untuk 3 sumber aktif
const mockSources: SourceStatusItem[] = [
  {
    id: "src-gempolin",
    namaSumber: "Rekap Pengolahan Gempolin",
    kategori: "Operasional Pengolahan KSM",
    frekuensi: "Mingguan (Setiap Senin)",
    periodeLaporan: "Minggu III Nov 2026",
    waktuSumber: "23 Nov 2026, 17:15 WIB",
    waktuImpor: "24 Nov 2026, 08:20 WIB",
    status: "mutakhir",
    keterangan:
      "Data pengolahan mingguan terbaru telah berhasil diimpor dan diverifikasi.",
    href: "/admin/gempolin",
  },
  {
    id: "src-demografi",
    namaSumber: "Demografi & Partisipasi Warga",
    kategori: "Survei Rumah Tangga & Pilah-Olah",
    frekuensi: "Bulanan (Awal Bulan)",
    periodeLaporan: "November 2026",
    waktuSumber: "01 Nov 2026, 10:00 WIB",
    waktuImpor: "02 Nov 2026, 09:15 WIB",
    status: "mutakhir",
    keterangan:
      "Data demografi 6 RW dan 67 RT bulan berjalan valid dan aktif di dashboard.",
    href: "/admin/demografi",
  },
  {
    id: "src-bank-sampah",
    namaSumber: "Informasi Bank Sampah",
    kategori: "Rekap Timbangan Agregat Non-Finansial",
    frekuensi: "Bulanan (Akhir Bulan)",
    periodeLaporan: "Oktober 2026",
    waktuSumber: "31 Okt 2026, 17:05 WIB",
    waktuImpor: "01 Nov 2026, 14:00 WIB",
    status: "perlu_pembaruan",
    keterangan:
      "Rekap penimbangan periode November 2026 belum masuk dari unit bank sampah.",
    href: "/admin/bank-sampah",
  },
];

// BR-10: Riwayat impor atomik (replace/rollback) mencakup 3 sumber data (12 entri untuk paginasi 2 halaman)
const mockAuditLogs: SyncAuditLogItem[] = [
  {
    id: "log-012",
    waktuImpor: "24 Nov 2026, 08:20 WIB",
    namaBerkas: "rekap_gempolin_minggu3_nov2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 134,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil diproses penuh.",
  },
  {
    id: "log-011",
    waktuImpor: "22 Nov 2026, 15:40 WIB",
    namaBerkas: "bank_sampah_draft_nov2026.xlsx",
    sumberData: "Informasi Bank Sampah",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 0,
    barisDitolak: 4,
    status: "rollback",
    catatan:
      "Ditemukan kolom nilai berat negatif pada 4 kategori. Transaksi dibatalkan otomatis.",
  },
  {
    id: "log-010",
    waktuImpor: "18 Nov 2026, 08:30 WIB",
    namaBerkas: "rekap_gempolin_minggu2_nov2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 128,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil menggantikan rekap sebelumnya.",
  },
  {
    id: "log-009",
    waktuImpor: "10 Nov 2026, 09:00 WIB",
    namaBerkas: "rekap_gempolin_minggu1_nov2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 115,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil diproses penuh.",
  },
  {
    id: "log-008",
    waktuImpor: "02 Nov 2026, 09:15 WIB",
    namaBerkas: "demografi_partisipasi_nov2026.xlsx",
    sumberData: "Demografi & Partisipasi Warga",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 67,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Data bulanan 6 RW dan 67 RT terverifikasi lengkap.",
  },
  {
    id: "log-007",
    waktuImpor: "01 Nov 2026, 14:00 WIB",
    namaBerkas: "bank_sampah_rekap_okt2026.xlsx",
    sumberData: "Informasi Bank Sampah",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 12,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Rekap agregat 12 kategori timbangan unit bank sampah tersimpan.",
  },
  {
    id: "log-006",
    waktuImpor: "28 Okt 2026, 10:15 WIB",
    namaBerkas: "rekap_gempolin_minggu4_okt2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 122,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil diproses penuh.",
  },
  {
    id: "log-005",
    waktuImpor: "25 Okt 2026, 11:20 WIB",
    namaBerkas: "draft_rekap_rw03_format_salah.xlsx",
    sumberData: "Demografi & Partisipasi Warga",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 0,
    barisDitolak: 15,
    status: "rollback",
    catatan:
      "Struktur kolom tidak sesuai skema template. Transaksi dibatalkan otomatis.",
  },
  {
    id: "log-004",
    waktuImpor: "20 Okt 2026, 08:45 WIB",
    namaBerkas: "rekap_gempolin_minggu3_okt2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 119,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil diproses penuh.",
  },
  {
    id: "log-003",
    waktuImpor: "13 Okt 2026, 09:05 WIB",
    namaBerkas: "rekap_gempolin_minggu2_okt2026.xlsx",
    sumberData: "Rekap Pengolahan Gempolin",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 112,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Pembaruan mingguan berhasil diproses penuh.",
  },
  {
    id: "log-002",
    waktuImpor: "03 Okt 2026, 13:30 WIB",
    namaBerkas: "demografi_partisipasi_okt2026.xlsx",
    sumberData: "Demografi & Partisipasi Warga",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 67,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Data bulanan 6 RW dan 67 RT terverifikasi lengkap.",
  },
  {
    id: "log-001",
    waktuImpor: "01 Okt 2026, 14:10 WIB",
    namaBerkas: "bank_sampah_rekap_sep2026.xlsx",
    sumberData: "Informasi Bank Sampah",
    adminPelaksana: "Admin Kelurahan Gempolsari",
    barisBerhasil: 12,
    barisDitolak: 0,
    status: "sukses",
    catatan: "Rekap agregat timbangan unit bank sampah periode September tersimpan.",
  },
];

export const sinkronisasiMockDataset: SinkronisasiDataset = {
  stats: calculateSyncSummaryStats(mockSources, mockAuditLogs),
  sources: mockSources,
  logs: mockAuditLogs,
};
