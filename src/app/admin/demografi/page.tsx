import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { getParticipationMap } from "@/lib/api/report";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import { buildDemografiDataset } from "@/lib/demografi-service";
import { toParticipationRecords, toRtFeatureCollection } from "@/lib/spatial-service";
import type { Metadata } from "next";
import DemografiClient from "./demografi-client";

export const metadata: Metadata = {
  title: "Demografi & 6 Indikator Partisipasi | Gempolin Kelurahan Gempolsari",
  description:
    "Analisis mendalam data demografi dan 6 indikator pilah-olah sampah warga Kelurahan Gempolsari",
};

// Satu fetch untuk tabel hierarki, statistik peta, dan geometri; filter diturunkan di klien.
export default async function DemografiPage() {
  const token = await requireToken();
  const map = await withAuthRedirect(getParticipationMap({ level: "rt" }, token));
  const regions = map.data?.regions ?? [];
  const geojson =
    map.meta.geometry_available !== false && map.data?.geojson
      ? toRtFeatureCollection(map.data.geojson)
      : null;

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Demografi & 6 Indikator Partisipasi" />
      <DemografiClient
        initialData={buildDemografiDataset(regions, map.meta.source)}
        records={toParticipationRecords(regions)}
        geojson={geojson}
      />
    </div>
  );
}
