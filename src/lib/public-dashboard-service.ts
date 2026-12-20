// Pemetaan respons API laporan publik → view model Dashboard Publik (P-01).
// Murni (tanpa fetch) agar bisa diuji dengan fixture asli.
import type {
  GempolinByRegionResponse,
  GempolinProcessingMethodsResponse,
  GempolinTrendResponse,
  RegionsResponse,
  SourceMeta,
  SummaryResponse,
} from "@/lib/api/report-schemas";
import { isoWeekOf, isoWeekRange, toApiPeriod } from "@/lib/filters/public-filter";
import { wasteCategory } from "@/lib/gempolin-service";
import type { GempolinBulananSummary, GempolinRtSummary } from "@/types/gempolin";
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
  processingMethods?: GempolinProcessingMethodsResponse | null;
}

// Hormati flag `available` dari API (selaras dengan peta, spatial-service).
const indicator = (v: { numerator: number; denominator: number; available: boolean }): AggregatedIndicator => ({
  numerator: v.numerator,
  denominator: v.denominator,
  percentage: v.available ? calculateParticipationRate(v.numerator, v.denominator) : null,
});

type Composition = NonNullable<NonNullable<SummaryResponse["data"]>["gempolin"]>["composition"];

/**
 * Organik vs anorganik hanya bila komposisi lengkap: setiap kategori dikenali dan jumlahnya
 * sama dengan berat terverifikasi. Selain itu null agar donat tidak melabeli subtotal "Total Masuk".
 */
export function splitComposition(composition: Composition, verifiedKg: number | null) {
  const none = { organikKg: null, nonOrganikKg: null };
  if (!composition || verifiedKg === null) return none;
  let organikKg = 0;
  let nonOrganikKg = 0;
  for (const c of composition) {
    const jenis = wasteCategory(c.category)?.jenis;
    if (jenis === "organik") organikKg += c.verified_weight_kg;
    else if (jenis === "anorganik") nonOrganikKg += c.verified_weight_kg;
    else return none;
  }
  return Math.abs(organikKg + nonOrganikKg - verifiedKg) < 0.001 ? { organikKg, nonOrganikKg } : none;
}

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

function scopeLabel(f: PublicFilterState): string {
  if (f.rw === "all") return "Kelurahan Gempolsari";
  return f.rt === "all" ? `RW ${f.rw}` : `RT ${f.rt} RW ${f.rw}`;
}

export function buildPublicDashboard(
  { summary, trend, byRegion, processingMethods }: PublicDashboardInput,
  filter: PublicFilterState,
): PublicDashboardViewModel {
  const sources = summary?.meta.sources;
  const demo = summary?.data?.demography_and_participation?.regions[0] ?? null;
  const gem = summary?.data?.gempolin ?? null;
  const demoAvailable = Boolean(sources?.demography.available && demo);
  const gemAvailable = Boolean(sources?.gempolin.available && gem);
  const regions = byRegion?.meta.source.available ? byRegion.data?.regions ?? [] : [];
  const series = trend?.meta.source.available ? trend.data?.series ?? [] : [];

  const { organikKg, nonOrganikKg } = splitComposition(gem?.composition, gem?.verified_weight_kg ?? null);

  const i = demoAvailable ? demo?.indicators : undefined;
  const empty = { numerator: 0, denominator: 0, available: false };

  return {
    scopeLabel: scopeLabel(filter),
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
      processingMethodAvailable: Boolean(
        processingMethods
          ? processingMethods.meta.source.available && processingMethods.data?.methods
          : sources?.processing_by_method?.available,
      ),
      metodeBreakdown: (processingMethods?.data?.methods ?? []).map((m) => ({
        method: m.label.replace(/^Metode:\s*/i, ""),
        requestCount: m.request_count,
      })),
      rtBreakdown: regions.flatMap((r) =>
        r.region.level === "rt" && r.region.rw && r.region.rt &&
        /^\d{1,3}$/.test(r.region.rw) && /^\d{1,3}$/.test(r.region.rt)
          ? [
              {
                id: `${r.region.rw}-${r.region.rt}`,
                rw: `RW ${r.region.rw}`,
                rt: `RT ${r.region.rt}`,
                verifiedKg: r.verified_weight_kg,
                processedKg: r.processed_weight_kg,
                requestCount: r.request_count,
              },
            ]
          : [],
      ),
      trendPoints: series.filter((p) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p.period)).map((p) => ({
        key: p.period,
        label: formatPeriodeLabel(p.period),
        verifiedKg: p.verified_weight_kg,
        processedKg: p.processed_weight_kg,
        requestCount: p.request_count,
        processedRequests: p.processed_request_count,
      })),
    },
  };
}

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "Asia/Jakarta" });

// Grafik membandingkan seluruh RT di RW terpilih. Tabel mengikuti filter sampai tingkat RT.
export function getPublicTableRows(
  { rtBreakdown, trendPoints }: PublicDashboardViewModel["gempolin"],
  { rw, rt }: Pick<PublicFilterState, "rw" | "rt">,
): { perRt: GempolinRtSummary[]; monthly: GempolinBulananSummary[] } {
  const perRt = rtBreakdown
    .filter((item) => (rw === "all" || item.rw === `RW ${rw}`) && (rt === "all" || item.rt === `RT ${rt}`))
    .map((item) => ({
      rwId: item.rw,
      rwNama: item.rw,
      rtId: item.id,
      rtNama: item.rt,
      totalRequest: item.requestCount,
      totalTerolah: item.processedKg,
      totalVerifikasi: item.verifiedKg,
      organikKg: null,
      anorganikKg: null,
      residuKg: null,
    }))
    .sort((a, b) => a.rtId.localeCompare(b.rtId));
  const monthly = trendPoints.map((point) => ({
    periode: point.key,
    label: point.label,
    singkatan: shortMonth.format(new Date(`${point.key}-01T00:00:00Z`)),
    totalRequest: point.requestCount,
    totalTerolah: point.processedKg,
    totalVerifikasi: point.verifiedKg,
  })).sort((a, b) => b.periode.localeCompare(a.periode));
  return { perRt, monthly };
}

const todayWib = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Semua bulan "YYYY-MM" dari start s.d. end (inklusif), terbaru dulu. */
function monthKeys(start: string, end: string): string[] {
  const keys: string[] = [];
  let [y, m] = start.slice(0, 7).split("-").map(Number);
  for (let k = start.slice(0, 7); k <= end.slice(0, 7); ) {
    keys.push(k);
    if (++m > 12) [y, m] = [y + 1, 1];
    k = `${y}-${String(m).padStart(2, "0")}`;
  }
  return keys.reverse();
}

/** Semua minggu ISO yang menyentuh rentang start s.d. end, terbaru dulu. */
function weekKeys(start: string, end: string): string[] {
  const keys = new Set<string>();
  const last = Date.parse(`${end}T00:00:00Z`);
  for (let t = Date.parse(`${start}T00:00:00Z`); t <= last; t += 7 * 86_400_000) {
    keys.add(isoWeekOf(new Date(t).toISOString().slice(0, 10)));
  }
  keys.add(isoWeekOf(end));
  return [...keys].reverse();
}

function weekLabel(key: string): string {
  const { from, to } = isoWeekRange(key);
  return `Minggu ${Number(key.slice(6))} (${formatWibDate(from)} – ${formatWibDate(to)})`;
}

export function buildPublicOptions(
  regions: RegionsResponse | null,
  gempolin: SourceMeta | undefined,
): PublicDashboardOptions {
  const latestDate = gempolin?.period_end ?? todayWib();
  const earliestDate = gempolin?.period_start ?? latestDate;

  const rtsByRw: Record<string, string[]> = {};
  for (const rt of regions?.data?.rts ?? []) (rtsByRw[rt.rw] ??= []).push(rt.rt);

  return {
    latestDate,
    availableMonths: monthKeys(earliestDate, latestDate).map((key) => ({ key, label: formatPeriodeLabel(key) })),
    availableWeeks: weekKeys(earliestDate, latestDate).map((key) => ({ key, label: weekLabel(key) })),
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
