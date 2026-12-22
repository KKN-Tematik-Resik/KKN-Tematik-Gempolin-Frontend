// /admin/sources/status → data halaman Sinkronisasi (A-07). Murni, diuji dengan fixture.
import type { SourcesStatusResponse } from "@/lib/api/report-schemas";
import { isPublishedStatus } from "@/lib/import/schemas";
import { formatWibDate, formatWibTimestamp } from "@/utils/formatters";
import type {
  SinkronisasiDataset,
  SourceStatusItem,
  SyncAuditLogItem,
} from "@/types/sinkronisasi";

const SOURCE_INFO: Record<string, { kategori: string; frekuensi: string; href: string }> = {
  gempolin: { kategori: "Operasional Pengolahan KSM", frekuensi: "Mingguan", href: "/admin/gempolin" },
  demography: { kategori: "Survei Rumah Tangga & Pilah-Olah", frekuensi: "Bulanan", href: "/admin/demografi" },
  bank_sampah: { kategori: "Rekap Timbangan Agregat Non-Finansial", frekuensi: "Bulanan", href: "/admin/bank-sampah" },
};

const wibMonth = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 7);

export function buildSinkronisasiDataset(sources: SourcesStatusResponse, nowIso: string): SinkronisasiDataset {
  const list = sources.data?.sources ?? [];

  // Sumber "pending" (mis. Bank Sampah) belum diintegrasikan: tampil, tetapi tidak dihitung perlu tindakan.
  const isPending = (s: (typeof list)[number]) => s.integration_mode === "pending";

  const items: SourceStatusItem[] = list.map((s) => {
    const info = SOURCE_INFO[s.code];
    const { period_start: start, period_end: end } = s.active;
    const waktuTerbit = formatWibTimestamp(s.active.published_at);
    return {
      id: s.code,
      namaSumber: s.name,
      kategori: info?.kategori ?? "-",
      frekuensi: info?.frekuensi ?? "-",
      periodeLaporan: start && end ? `${formatWibDate(start)} – ${formatWibDate(end)}` : s.active.available ? "Snapshot terbaru" : "-",
      waktuSumber: s.active.source_updated_at ? formatWibTimestamp(s.active.source_updated_at) : "Tidak diketahui",
      // BR-11: tiga waktu terpisah; penerimaan data aktif ≠ terbit ≠ upaya impor terakhir.
      waktuImpor: formatWibTimestamp(s.active.received_at),
      waktuTerbit,
      waktuUpayaTerakhir: formatWibTimestamp(s.latest_attempt?.received_at),
      // shortcut: "mutakhir" = data aktif tersedia (label "Aktif"), tanpa ambang keterlambatan; ganti setelah TBD-11 diputuskan.
      status: isPending(s) ? "belum_terintegrasi" : s.active.available ? "mutakhir" : "perlu_pembaruan",
      keterangan: isPending(s)
        ? "Belum tersedia: integrasi sumber ini belum dijalankan."
        : s.active.available
          ? `Data aktif terbit ${waktuTerbit} dan tampil di dashboard.`
          : "Belum ada data aktif dari sumber ini.",
      href: info?.href,
    };
  });

  const logs: SyncAuditLogItem[] = list.flatMap((s) =>
    s.latest_attempt
      ? [
          {
            id: `batch-${s.latest_attempt.batch_id}`,
            waktuImpor: formatWibTimestamp(s.latest_attempt.received_at),
            namaBerkas: null, // /admin/sources/status belum mengirim nama berkas
            sumberData: s.name,
            adminPelaksana: s.latest_attempt.performed_by_username ?? "-",
            barisBerhasil: s.latest_attempt.valid_rows,
            barisDitolak: s.latest_attempt.rejected_rows,
            status: s.latest_attempt.status,
            catatan:
              s.latest_attempt.flagged_rows > 0
                ? `${s.latest_attempt.flagged_rows} baris ditandai peringatan.`
                : "",
          },
        ]
      : [],
  );

  const month = wibMonth(nowIso);
  const integrated = list.filter((s) => !isPending(s));
  const sumberPerluPembaruan = integrated.filter((s) => !s.active.available).length;

  return {
    stats: {
      statusSistem: sumberPerluPembaruan > 0 ? "perlu_tindakan" : "normal",
      totalSumber: integrated.length,
      sumberMutakhir: integrated.length - sumberPerluPembaruan,
      sumberPerluPembaruan,
      totalImporBulanIni: list.filter(
        (s) => s.latest_attempt?.received_at && wibMonth(s.latest_attempt.received_at) === month,
      ).length,
    },
    sources: items,
    logs,
  };
}

export interface AuditLogFilterOptions {
  sourceFilter: string;
  statusFilter: string; // "semua" atau status batch API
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
      statusFilter === "semua" ||
      item.status === statusFilter ||
      (statusFilter === "published" && isPublishedStatus(item.status));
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
