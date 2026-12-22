import { Suspense } from "react";
import { getDataFreshness } from "@/lib/api/report";
import type { RtFeatureCollection, SpatialRecord } from "@/lib/spatial-service";
import { formatWibTimestamp } from "@/utils/formatters";
import SpatialView from "./spatial-view";

interface SpatialPageClientProps {
  records: SpatialRecord[];
  geojson: RtFeatureCollection | null;
}

async function SpatialFreshness() {
  const result = await getDataFreshness().catch(() => null);
  const source = result?.data?.sources.demography;
  const updated = source?.source_updated_at_known && source.source_updated_at;
  const published = source?.published_at;
  return (
    <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
      {updated ? `Pembaruan sumber · ${formatWibTimestamp(updated)}`
        : published ? `Publikasi · ${formatWibTimestamp(published)}`
        : "Waktu pembaruan belum tersedia"}
    </p>
  );
}

export default function SpatialPageClient(props: SpatialPageClientProps) {
  return (
    <SpatialView
      {...props}
      freshness={
        <Suspense fallback={null}>
          <SpatialFreshness />
        </Suspense>
      }
    />
  );
}
