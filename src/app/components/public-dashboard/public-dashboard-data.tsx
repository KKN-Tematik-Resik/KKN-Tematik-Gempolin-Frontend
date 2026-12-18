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
import PublicDashboardClientWrapper from "./public-dashboard-client-wrapper";

// Server Component async: diambil di dalam <Suspense> agar layout publik tampil lebih dulu.
export default async function PublicDashboardData({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filter = parsePublicFilter(await searchParams);
  const { rw, rt } = filter;
  const { from, to } = toApiPeriod(filter);
  const period = { from, to };

  const [regions, summary, trend, byRegion, processingMethods] = await Promise.all([
    getRegions(),
    nullOn422(getSummary({ rw, rt, ...period })),
    nullOn422(getGempolinTrend({ rw, rt, grain: "monthly", ...trendWindow(filter) })),
    // Grafik "Total Sampah per RT" selalu per RT; filter RW ada di dalam grafik.
    nullOn422(getGempolinByRegion({ rw, level: "rt", ...period })),
    nullOn422(getGempolinProcessingMethods({ rw, rt, ...period })),
  ]);

  return (
    <PublicDashboardClientWrapper
      filter={filter}
      viewModel={buildPublicDashboard({ summary, trend, byRegion, processingMethods }, filter)}
      options={buildPublicOptions(regions, summary?.meta.sources.gempolin)}
    />
  );
}
