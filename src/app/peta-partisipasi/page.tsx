import PublicLayout from "@/layout/public-layout";
import { apiFetch } from "@/lib/api/client";
import {
  INDICATOR_TO_API,
  parseIndicator,
  toParticipationRecords,
  toRtFeatureCollection,
} from "@/lib/spatial-service";
import type { Metadata } from "next";
import SpatialPageClient from "./components/spatial-page-client";
import { publicMapSchema } from "./map-response";

export const metadata: Metadata = {
  title: "Peta Partisipasi Spasial | Gempolin Kelurahan Gempolsari",
  description:
    "Visualisasi Geografis 5-Kelas Sebaran Partisipasi Pengelolaan Sampah Warga Kelurahan Gempolsari",
};

// Satu fetch (ter-cache 300 dtk): tiap region memuat 6 indikator, jadi filter diturunkan di klien tanpa fetch ulang.
export default async function PetaPartisipasiPage({
  searchParams,
}: {
  searchParams: Promise<{ indikator?: string | string[] }>;
}) {
  const { indikator } = await searchParams;
  const indicator = parseIndicator(Array.isArray(indikator) ? indikator[0] : indikator);
  const map = await apiFetch({
    path: "/v1/public/participation/map",
    query: { level: "rt", indicator: INDICATOR_TO_API[indicator] },
    schema: publicMapSchema,
  });
  const records = toParticipationRecords(map.data?.regions ?? [], map.meta);
  const geojson =
    map.meta.geometry_available !== false &&
    map.meta.map_status !== "geometry_unavailable" &&
    map.data?.geojson
      ? toRtFeatureCollection(map.data.geojson)
      : null;

  return (
    <PublicLayout>
      <SpatialPageClient records={records} geojson={geojson?.features.length ? geojson : null} />
    </PublicLayout>
  );
}
