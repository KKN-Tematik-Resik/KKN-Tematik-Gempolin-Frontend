// Pemetaan respons API laporan publik → view model Dashboard Publik (P-01).
// Murni (tanpa fetch) agar bisa diuji dengan fixture asli.
import type {
  GempolinByRegionResponse,
  GempolinTrendResponse,
  RegionsResponse,
  SourceMeta,
  SummaryResponse,
} from "@/lib/api/report-schemas";
import { isoWeekOf, toApiPeriod } from "@/lib/filters/public-filter";
import type {
  AggregatedIndicator,
  GroupFreshnessMeta,
  PeriodGranularity,
  PublicDashboardOptions,
  PublicDashboardViewModel,
  PublicFilterState,
} from "@/types/public-dashboard";
import { calculateParticipationRate } from "@/utils/calculations";
import { formatPeriodeLabel, formatWibDate, formatWibTimestamp } from "@/utils/formatters";

export interface PublicDashboardInput {
  summary: SummaryResponse | null;
  trend: GempolinTrendResponse | null;
  byRegion: GempolinByRegionResponse | null;
}

const indicator = (v: { numerator: number; denominator: number }): AggregatedIndicator => ({
  numerator: v.numerator,
  denominator: v.denominator,
  percentage: calculateParticipationRate(v.numerator, v.denominator),
});

const range = (from: string, to: string) => `${formatWibDate(from)} – ${formatWibDate(to)}`;

const coverageStatus = (c: SourceMeta["coverage"]) => (typeof c === "object" ? c?.status : c);

function freshness(source: SourceMeta | undefined, fallbackPeriod: string): GroupFreshnessMeta {
  return {
    periodLabel:
      source?.period_start && source.period_end
        ? range(source.period_start, source.period_end)
        : fallbackPeriod,
    lastUpdatedWib: formatWibTimestamp(source?.published_at ?? source?.received_at),
    isStale: coverageStatus(source?.coverage) === "partial",
  };
}

function periodLabel(f: PublicFilterState, gempolin: SourceMeta | undefined): string {
  if (f.periodMode === "semua") {
    return gempolin?.period_start && gempolin.period_end
      ? `Seluruh periode (${range(gempolin.period_start, gempolin.period_end)})`
      : "Seluruh periode";
  }
  if (f.periodMode === "bulanan") return formatPeriodeLabel(f.selectedMonth);
  if (f.periodMode === "harian") return formatWibDate(f.selectedDate);
  const { from = "", to = "" } = toApiPeriod(f);
  return range(from, to);
}

function scopeLabel(f: PublicFilterState, kelurahan: string): string {
  if (f.rw === "all") return kelurahan;
  return f.rt === "all" ? `RW ${f.rw}` : `RT ${f.rt} RW ${f.rw}`;
}

export function buildPublicDashboard(
  { summary, trend, byRegion }: PublicDashboardInput,
  filter: PublicFilterState,
): PublicDashboardViewModel {
  const sources = summary?.meta.sources;
  const demo = summary?.data?.demography_and_participation?.regions[0] ?? null;
  const gem = summary?.data?.gempolin ?? null;
  const demoAvailable = Boolean(sources?.demography.available && demo);
  const gemAvailable = Boolean(sources?.gempolin.available && gem);

  const composition = gem?.composition;
  const organikKg = composition
    ? composition.filter((c) => c.category === "organik").reduce((s, c) => s + c.verified_weight_kg, 0)
    : null;
  const nonOrganikKg = composition
    ? composition.filter((c) => c.category === "non_organik").reduce((s, c) => s + c.verified_weight_kg, 0)
    : null;

  const i = demo?.indicators;
  const empty = { numerator: 0, denominator: 0 };

  return {
    scopeLabel: scopeLabel(filter, demo?.region.level === "kelurahan" ? demo.region.label : "Kelurahan Gempolsari"),
    periodLabel: periodLabel(filter, sources?.gempolin),
    hasAnyData: demoAvailable || gemAvailable,
    demografi: {
      available: demoAvailable,
      meta: freshness(sources?.demography, "Snapshot terbaru"),
      totalRumah: demo?.counts.houses_total ?? null,
      totalKk: demo?.counts.households_total ?? null,
      totalWarga: demo?.counts.residents_total ?? null,
      indicators: {
        rumahMemilah: indicator(i?.houses_sorting ?? empty),
        rumahMengolah: indicator(i?.houses_processing ?? empty),
        kkMemilah: indicator(i?.households_sorting ?? empty),
        kkMengolah: indicator(i?.households_processing ?? empty),
        wargaMemilah: indicator(i?.residents_sorting ?? empty),
        wargaMengolah: indicator(i?.residents_processing ?? empty),
      },
    },
    gempolin: {
      available: gemAvailable,
      meta: freshness(sources?.gempolin, "—"),
      totalRequests: gem?.request_count ?? null,
      verifiedWeightKg: gem?.verified_weight_kg ?? null,
      processedRequests: gem?.processed_request_count ?? null,
      organikKg,
      nonOrganikKg,
      // API belum menyediakan dimensi metode pengolahan (meta.sources.processing_by_method).
      processingMethodAvailable: sources?.processing_by_method?.available ?? false,
      metodeBreakdown: [],
      rtBreakdown: (byRegion?.data?.regions ?? []).flatMap((r) =>
        r.region.rw && r.region.rt
          ? [
              {
                id: `${r.region.rw}-${r.region.rt}`,
                rw: `RW ${r.region.rw}`,
                rt: `RT ${r.region.rt}`,
                verifiedKg: r.verified_weight_kg,
                requestCount: r.request_count,
              },
            ]
          : [],
      ),
      trendPoints: (trend?.data?.series ?? []).map((p) => ({
        key: p.period,
        label: p.period.length === 7 ? formatPeriodeLabel(p.period) : formatWibDate(p.period),
        verifiedKg: p.verified_weight_kg,
        requestCount: p.request_count,
        processedRequests: p.processed_request_count,
      })),
    },
  };
}

const todayWib = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

export function buildPublicOptions(
  regions: RegionsResponse | null,
  gempolin: SourceMeta | undefined,
): PublicDashboardOptions {
  const latestDate = gempolin?.period_end ?? todayWib();

  const rtsByRw: Record<string, string[]> = {};
  for (const rt of regions?.data?.rts ?? []) (rtsByRw[rt.rw] ??= []).push(rt.rt);

  return {
    latestDate,
    availableRws: (regions?.data?.rws ?? []).map((r) => r.rw),
    rtsByRw,
  };
}

/** Ganti mode periode dan isi nilai periodenya dari tanggal data terakhir bila belum ada. */
export function defaultsForMode(
  f: PublicFilterState,
  mode: PeriodGranularity,
  o: PublicDashboardOptions,
): PublicFilterState {
  const latest = o.latestDate;
  return {
    ...f,
    periodMode: mode,
    selectedDate: f.selectedDate || latest,
    selectedWeek: f.selectedWeek || isoWeekOf(latest),
    selectedMonth: f.selectedMonth || latest.slice(0, 7),
    startDate: f.startDate || `${latest.slice(0, 7)}-01`,
    endDate: f.endDate || latest,
  };
}
