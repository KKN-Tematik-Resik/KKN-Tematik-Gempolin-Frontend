import PublicLayout from "@/layout/public-layout";
import { getParticipationMap } from "@/lib/api/report";
import { toParticipationRecords, toRtFeatureCollection } from "@/lib/spatial-service";
import type { Metadata } from "next";
import SpatialPageClient from "./components/spatial-page-client";

export const metadata: Metadata = {
  title: "Peta Partisipasi Spasial | Gempolin Kelurahan Gempolsari",
  description:
    "Visualisasi Geografis 5-Kelas Sebaran Partisipasi Pengelolaan Sampah Warga Kelurahan Gempolsari",
};

// Satu fetch (ter-cache 300 dtk): tiap region memuat 6 indikator, jadi filter diturunkan di klien tanpa fetch ulang.
export default async function PetaPartisipasiPage() {
  const map = await getParticipationMap({ level: "rt" });
  const geojson =
    map.meta.geometry_available !== false && map.data?.geojson
      ? toRtFeatureCollection(map.data.geojson)
      : null;

  return (
    <PublicLayout>
      <SpatialPageClient records={toParticipationRecords(map.data?.regions ?? [])} geojson={geojson} />
    </PublicLayout>
  );
}
