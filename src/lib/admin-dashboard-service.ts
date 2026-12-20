// Pemetaan respons API admin → data Dashboard Admin (A-02). Murni, diuji dengan fixture.
import type {
  DemographyResponse,
  GempolinByRegionResponse,
  SourcesStatusResponse,
  SummaryResponse,
} from "@/lib/api/report-schemas";
import type {
  AdminDashboardFailures,
  DataSourceStatus,
  DataSourceType,
  OperationalMetrics,
  RtMonitoringRow,
} from "@/types/admin-dashboard";
import { calculateParticipationRate } from "@/utils/calculations";
import { formatWibDate, formatWibTimestamp } from "@/utils/formatters";
import { importStatusLabel } from "@/lib/import/schemas";

// null = endpoint gagal; halaman tetap tampil dengan bagian lain (NFR-22).
export interface AdminDashboardInput {
  summary: SummaryResponse | null;
  sources: SourcesStatusResponse | null;
  demographyRt: DemographyResponse | null;
  gempolinRt: GempolinByRegionResponse | null;
}

const SOURCE_TYPES: Record<string, { source: DataSourceType; label: string }> = {
  gempolin_recap: { source: "gempolin", label: "Rekap Pengolahan Gempolin" },
  demography_snapshot: { source: "demografi", label: "Snapshot Demografi & Partisipasi" },
};

export function buildAdminDashboard({ summary, sources, demographyRt, gempolinRt }: AdminDashboardInput): {
  metrics: OperationalMetrics;
  statuses: DataSourceStatus[];
  rows: RtMonitoringRow[];
  failed: AdminDashboardFailures;
} {
  const list = (sources?.data?.sources ?? []).filter((s) => s.active.dataset_type in SOURCE_TYPES);
  const attempts = list.flatMap((s) => (s.latest_attempt ? [s.latest_attempt] : []));
  const lastReceived = attempts
    .map((a) => a.received_at)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  // BR-07: sumber tidak tersedia → null ("Data tidak tersedia"), bukan 0 kg.
  const gem = summary?.meta.sources.gempolin.available ? (summary.data?.gempolin ?? null) : null;

  const statuses = list.flatMap((s): DataSourceStatus[] => {
    const type = SOURCE_TYPES[s.active.dataset_type];
    const { period_start: start, period_end: end } = s.active;
    return [
      {
        source: type.source,
        name: s.name,
        sourceTypeLabel: type.label,
        status: s.active.available ? "terkini" : "perlu_diperbarui",
        dataPeriod: start && end ? `${formatWibDate(start)} – ${formatWibDate(end)}` : "Snapshot terbaru",
        sourceUpdatedAt: s.active.source_updated_at ? formatWibTimestamp(s.active.source_updated_at) : "Tidak diketahui",
        lastImportAt: formatWibTimestamp(s.latest_attempt?.received_at ?? s.active.received_at),
        recordCount: s.latest_attempt?.valid_rows ?? 0,
        syncResult: s.latest_attempt ? importStatusLabel(s.latest_attempt.status) : "-",
        isOutdated: !s.active.available,
      },
    ];
  });

  const gemByRt = new Map(
    (gempolinRt?.meta.source.available ? (gempolinRt.data?.regions ?? []) : []).map((r) => [`${r.region.rw}-${r.region.rt}`, r]),
  );
  const updated = formatWibTimestamp(demographyRt?.meta.source.received_at);

  const demographyRows = (demographyRt?.meta.source.available ? (demographyRt.data?.regions ?? []) : []).flatMap(({ region, counts, indicators, complete }): RtMonitoringRow[] => {
    if (!region.rw || !region.rt) return [];
    const g = gemByRt.get(`${region.rw}-${region.rt}`);
    return [
      {
        id: `${region.rw}-${region.rt}`,
        rw: `RW ${region.rw}`,
        rt: `RT ${region.rt}`,
        kodeWilayah: "",
        periode: "",
        totalRumah: counts.houses_total,
        totalKk: counts.households_total,
        totalWarga: counts.residents_total,
        rumahMemilah: counts.houses_sorting,
        rumahMengolah: counts.houses_processing,
        partisipasiMemilahPct: indicators.houses_sorting.available
          ? calculateParticipationRate(counts.houses_sorting, counts.houses_total)
          : null,
        partisipasiMengolahPct: indicators.houses_processing.available
          ? calculateParticipationRate(counts.houses_processing, counts.houses_total)
          : null,
        gempolinRequests: g?.request_count ?? null,
        gempolinProcessedKg: g?.processed_weight_kg ?? null,
        statusKualitas: counts.houses_total === 0 ? "kosong" : complete ? "lengkap" : "ditandai",
        terakhirDiperbarui: updated,
      },
    ];
  });

  // RT yang hanya ada di Gempolin tetap tampil; demografinya null, bukan 0 (BR-07).
  const demographyIds = new Set(demographyRows.map((r) => r.id));
  const gempolinUpdated = formatWibTimestamp(gempolinRt?.meta.source.received_at);
  const gempolinOnlyRows = [...gemByRt].flatMap(([id, g]): RtMonitoringRow[] => {
    if (!g.region.rw || !g.region.rt || demographyIds.has(id)) return [];
    return [
      {
        id,
        rw: `RW ${g.region.rw}`,
        rt: `RT ${g.region.rt}`,
        kodeWilayah: "",
        periode: "",
        totalRumah: null,
        totalKk: null,
        totalWarga: null,
        rumahMemilah: null,
        rumahMengolah: null,
        partisipasiMemilahPct: null,
        partisipasiMengolahPct: null,
        gempolinRequests: g.request_count,
        gempolinProcessedKg: g.processed_weight_kg,
        statusKualitas: "kosong",
        terakhirDiperbarui: gempolinUpdated,
      },
    ];
  });

  return {
    metrics: {
      totalRequests: gem?.request_count ?? null,
      totalProcessedWeightKg: gem?.processed_weight_kg ?? null,
      verifiedWeightKg: gem?.verified_weight_kg ?? null,
      // Belum ada riwayat impor → null, bukan 0 baris.
      flaggedRowsCount: attempts.length > 0 ? attempts.reduce((n, a) => n + a.flagged_rows, 0) : null,
      rejectedRowsCount: attempts.length > 0 ? attempts.reduce((n, a) => n + a.rejected_rows, 0) : null,
      lastImportDate: lastReceived ? formatWibTimestamp(lastReceived) : "-",
    },
    statuses,
    rows: [...demographyRows, ...gempolinOnlyRows].sort((a, b) =>
      a.id.localeCompare(b.id, "id", { numeric: true }),
    ),
    failed: {
      summary: summary === null,
      sources: sources === null,
      demography: demographyRt === null,
      gempolin: gempolinRt === null,
    },
  };
}

/**
 * BR-06 agregat rumah = Σ pembilang / Σ penyebut RT berpenghuni. Persen RT null berarti
 * indikator tidak tersedia; satu saja RT begitu (cakupan parsial) → null, bukan hitung ulang dari counts (BR-07).
 */
export function aggregateRumahParticipation(rows: RtMonitoringRow[]): {
  totalRumah: number | null;
  memilahPct: number | null;
  mengolahPct: number | null;
} {
  const rts = rows.filter((r) => r.totalRumah !== null);
  const totalRumah = rts.length > 0 ? rts.reduce((n, r) => n + (r.totalRumah ?? 0), 0) : null;
  const populated = rts.filter((r) => (r.totalRumah ?? 0) > 0);
  const rate = (pct: "partisipasiMemilahPct" | "partisipasiMengolahPct", count: "rumahMemilah" | "rumahMengolah") =>
    populated.every((r) => r[pct] !== null)
      ? calculateParticipationRate(populated.reduce((n, r) => n + (r[count] ?? 0), 0), totalRumah ?? 0)
      : null;
  return {
    totalRumah,
    memilahPct: rate("partisipasiMemilahPct", "rumahMemilah"),
    mengolahPct: rate("partisipasiMengolahPct", "rumahMengolah"),
  };
}
