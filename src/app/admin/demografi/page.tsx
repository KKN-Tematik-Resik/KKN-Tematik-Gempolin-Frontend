import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { getParticipationMap } from "@/lib/api/report";
import { toRtFeatureCollection } from "@/lib/spatial-service";
import type { Metadata } from "next";
import DemografiClient from "./demografi-client";
import { mockDemografiDataset } from "./mock-data";

export const metadata: Metadata = {
  title: "Demografi & 6 Indikator Partisipasi | Gempolin Kelurahan Gempolsari",
  description:
    "Analisis mendalam data demografi dan 6 indikator pilah-olah sampah warga Kelurahan Gempolsari",
};

export default async function DemografiPage() {
  // Bridge hingga Task 9: geometri dari API publik (ter-cache); angka masih mock.
  const map = await getParticipationMap({ level: "rt" });
  const geojson = map.data?.geojson ? toRtFeatureCollection(map.data.geojson) : null;
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Demografi & 6 Indikator Partisipasi" />
      <DemografiClient initialData={mockDemografiDataset} geojson={geojson} />
    </div>
  );
}
