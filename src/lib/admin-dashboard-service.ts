// Pemetaan respons API admin → data Dashboard Admin (A-02). Murni, diuji dengan fixture.
import type {
  DemographyResponse,
  GempolinByRegionResponse,
  SourcesStatusResponse,
  SummaryResponse,
} from "@/lib/api/report-schemas";
import type {
  DataSourceStatus,
  DataSourceType,
  OperationalMetrics,
  RtMonitoringRow,
} from "@/types/admin-dashboard";
import { calculateParticipationRate } from "@/utils/calculations";
import { formatWibDate, formatWibTimestamp } from "@/utils/formatters";
import { importStatusLabel } from "@/lib/import/schemas";

export interface AdminDashboardInput {
  summary: SummaryResponse;
  sources: SourcesStatusResponse;
  demographyRt: DemographyResponse;
  gempolinRt: GempolinByRegionResponse;
}

const SOURCE_TYPES: Record<string, { source: DataSourceType; label: string }> = {
  gempolin_recap: { source: "gempolin", label: "Rekap Pengolahan Gempolin" },
  demography_snapshot: { source: "demografi", label: "Snapshot Demografi & Partisipasi" },
};

export function buildAdminDashboard({ summary, sources, demographyRt, gempolinRt }: AdminDashboardInput): {
  metrics: OperationalMetrics;
  statuses: DataSourceStatus[];
  rows: RtMonitoringRow[];
} {
  const allSources = sources.data?.sources ?? [];
  const list = allSources.filter((s) => s.active.dataset_type in SOURCE_TYPES);
  const attempts = list.flatMap((s) => (s.latest_attempt ? [s.latest_attempt] : []));
  const lastReceived = attempts
    .map((a) => a.received_at)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  const gem = summary.data?.gempolin;
  const quality = summary.data?.import_quality;
  // Total import_quality menjumlah latest_attempt semua sumber; kurangi porsi sumber di luar SOURCE_TYPES.
  const countRows = (key: "flagged_rows" | "rejected_rows", total: number | null | undefined) =>
    total == null
      ? attempts.reduce((n, a) => n + a[key], 0)
      : Math.max(
          0,
          allSources.reduce((n, s) => (list.includes(s) ? n : n - (s.latest_attempt?.[key] ?? 0)), total),
        );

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
    (gempolinRt.data?.regions ?? []).map((r) => [`${r.region.rw}-${r.region.rt}`, r]),
  );
  const updated = formatWibTimestamp(demographyRt.meta.source.received_at);

  const demographyRows = (demographyRt.data?.regions ?? []).flatMap(({ region, counts, complete }): RtMonitoringRow[] => {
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
        partisipasiMemilahPct: calculateParticipationRate(counts.houses_sorting, counts.houses_total),
        partisipasiMengolahPct: calculateParticipationRate(counts.houses_processing, counts.houses_total),
        gempolinRequests: g?.request_count ?? null,
        gempolinProcessedKg: g?.processed_weight_kg ?? null,
        statusKualitas: counts.houses_total === 0 ? "kosong" : complete ? "lengkap" : "ditandai",
        terakhirDiperbarui: updated,
      },
    ];
  });

  // RT yang hanya ada di Gempolin tetap tampil; demografinya null, bukan 0 (BR-07).
  const demographyIds = new Set(demographyRows.map((r) => r.id));
  const gempolinUpdated = formatWibTimestamp(gempolinRt.meta.source.received_at);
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
      totalRequests: gem?.request_count ?? 0,
      totalProcessedWeightKg: gem?.processed_weight_kg ?? 0,
      verifiedWeightKg: gem?.verified_weight_kg ?? 0,
      flaggedRowsCount: countRows("flagged_rows", quality?.flagged_rows_latest_attempt_total),
      rejectedRowsCount: countRows("rejected_rows", quality?.rejected_rows_latest_attempt_total),
      lastImportDate: lastReceived ? formatWibTimestamp(lastReceived) : "-",
    },
    statuses,
    rows: [...demographyRows, ...gempolinOnlyRows].sort((a, b) =>
      a.id.localeCompare(b.id, "id", { numeric: true }),
    ),
  };
}
