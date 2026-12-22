import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { getParticipationMap, getSourcesStatus } from "@/lib/api/report";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import {
  buildDemografiCompleteness,
  buildDemografiDataset,
  buildDemografiSourceStatus,
  nullUnless401,
} from "@/lib/demografi-service";
import { toParticipationRecords, toRtFeatureCollection } from "@/lib/spatial-service";
import type { Metadata } from "next";
import DemografiClient from "./demografi-client";

export const metadata: Metadata = {
  title: "Demografi & 6 Indikator Partisipasi | Gempolin Kelurahan Gempolsari",
  description:
    "Analisis mendalam data demografi dan 6 indikator pilah-olah sampah warga Kelurahan Gempolsari",
};

// Satu fetch peta untuk tabel hierarki, statistik, dan geometri + status sumber; filter diturunkan di klien.
export default async function DemografiPage() {
  const token = await requireToken();
  const [map, sources] = await Promise.all([
    withAuthRedirect(getParticipationMap({ level: "rt" }, token)),
    withAuthRedirect(nullUnless401(getSourcesStatus(token))),
  ]);
  const regions = map.data?.regions ?? [];
  const geojson =
    map.meta.geometry_available !== false && map.data?.geojson
      ? toRtFeatureCollection(map.data.geojson)
      : null;
  // Meta diteruskan agar flag `available` indikator dihormati seperti peta publik (BR-07).
  // Di-spread karena prop opsionalnya baru ditambahkan ke DemografiClientProps saat integrasi Sprint 3.
  const sourceProps = {
    demografiSource: buildDemografiSourceStatus(sources, map.meta.source),
    completeness: buildDemografiCompleteness(regions),
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Demografi & 6 Indikator Partisipasi" />
      <DemografiClient
        initialData={buildDemografiDataset(regions, map.meta.source)}
        records={toParticipationRecords(regions, map.meta)}
        geojson={geojson}
        {...sourceProps}
      />
    </div>
  );
}
