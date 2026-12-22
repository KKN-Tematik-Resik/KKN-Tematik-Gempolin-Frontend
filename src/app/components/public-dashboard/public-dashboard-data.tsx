import {
  getGempolinByRegion,
  getGempolinProcessingMethods,
  getGempolinTrend,
  getRegions,
  getSummary,
  nullOn422,
} from "@/lib/api/report";
import { parsePublicFilter, toApiPeriod, trendWindow, type SearchParams } from "@/lib/filters/public-filter";
import { buildPublicDashboard, buildPublicOptions } from "@/lib/public-dashboard-service";
import type { SourceMeta } from "@/lib/api/report-schemas";
import { formatWibTimestamp } from "@/utils/formatters";
import PublicDashboardClientWrapper from "./public-dashboard-client-wrapper";

function updateLabel(source?: SourceMeta) {
  if (source?.source_updated_at_known && source.source_updated_at) {
    return `Pembaruan sumber ${formatWibTimestamp(source.source_updated_at)}`;
  }
  if (source?.published_at) return `Publikasi ${formatWibTimestamp(source.published_at)}`;
  if (source?.received_at) return `Diterima ${formatWibTimestamp(source.received_at)}`;
  return "Waktu pembaruan belum tersedia";
}

// Server Component async: diambil di dalam <Suspense> agar layout publik tampil lebih dulu.
export default async function PublicDashboardData({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filter = parsePublicFilter(await searchParams);
  const { rw, rt } = filter;
  const { from, to } = toApiPeriod(filter);
  const trendPeriod = trendWindow(filter);
  const period = { from, to };

  const [regions, summary, trend, byRegion, processingMethods] = await Promise.all([
    getRegions(),
    nullOn422(getSummary({ rw, rt, ...period })),
    nullOn422(getGempolinTrend({ rw, rt, grain: "monthly", ...trendPeriod })),
    // Grafik "Total Sampah per RT" selalu per RT; filter RW ada di dalam grafik.
    nullOn422(getGempolinByRegion({ rw, level: "rt", ...period })),
    nullOn422(getGempolinProcessingMethods({ rw, rt, ...period })),
  ]);

  const source = trend?.meta.source;
  const start = source?.period_start;
  const end = source?.period_end;
  const dashboard = buildPublicDashboard({ summary, trend, byRegion, processingMethods }, filter);
  dashboard.demografi.meta.lastUpdatedWib = updateLabel(summary?.meta.sources.demography);
  dashboard.gempolin.meta.lastUpdatedWib = updateLabel(summary?.meta.sources.gempolin);

  return (
    <PublicDashboardClientWrapper
      filter={filter}
      viewModel={dashboard}
      trendStart={start && trendPeriod.from && start < trendPeriod.from ? trendPeriod.from : start}
      trendEnd={end && trendPeriod.to && end > trendPeriod.to ? trendPeriod.to : end}
      options={buildPublicOptions(regions, summary?.meta.sources.gempolin)}
    />
  );
}
