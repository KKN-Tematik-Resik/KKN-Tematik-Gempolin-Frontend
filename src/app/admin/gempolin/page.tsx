import PageBreadcrumb from "@/components/common/page-breadcrumb";
import ImportActionBar from "@/components/sinkronisasi/import-action-bar";
import {
  getGempolinByRegion,
  getGempolinCompare,
  getGempolinOptions,
  getGempolinSummary,
  getGempolinTrend,
} from "@/lib/api/report";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import {
  buildGempolinDataset,
  monthRange,
  parseGempolinParams,
  resolveWasteType,
} from "@/lib/gempolin-service";
import type { SourceStatusItem } from "@/types/sinkronisasi";
import type { Metadata } from "next";
import GempolinClient from "./gempolin-client";

export const metadata: Metadata = {
  title: "Rekap Pengolahan Gempolin | Gempolin Kelurahan Gempolsari",
  description:
    "Rekapitulasi Operasional Pengolahan Sampah Gempolin - Kelurahan Gempolsari",
};

export default async function GempolinPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [token, sp] = await Promise.all([requireToken(), searchParams]);
  const params = parseGempolinParams(sp);
  const { periode, bandingkan } = params;
  // Options lebih dulu: jenis tak dikenal di URL tidak boleh sampai ke endpoint laporan (422).
  const options = await withAuthRedirect(getGempolinOptions(token));
  const jenis = resolveWasteType(params.jenis, options);
  const range = periode ? monthRange(periode) : {};
  const wasteFilter = jenis ? { waste_type: jenis } : {};

  // Laporan diambil paralel; tren bulanan & harian selalu seluruh riwayat (kecil, dipakai tabel & modal).
  const [summary, monthly, daily, byRegion, compare] = await Promise.all([
    withAuthRedirect(getGempolinSummary({ ...range, ...wasteFilter }, token)),
    withAuthRedirect(getGempolinTrend({ grain: "monthly", ...wasteFilter }, token)),
    withAuthRedirect(getGempolinTrend({ grain: "daily", ...wasteFilter }, token)),
    withAuthRedirect(getGempolinByRegion({ level: "rt", ...range, ...wasteFilter }, token)),
    periode && bandingkan
      ? withAuthRedirect(
          getGempolinCompare(
            {
              ...range,
              compare_from: monthRange(bandingkan).from,
              compare_to: monthRange(bandingkan).to,
              ...wasteFilter,
              ...(jenis ? { compare_waste_type: jenis } : {}),
            },
            token,
          ),
        )
      : null,
  ]);
  const dataset = buildGempolinDataset(
    { summary, monthly, daily, byRegion, compare, options },
    periode,
    bandingkan,
    jenis,
  );

  const gempolinSource: SourceStatusItem = {
    id: "gempolin",
    namaSumber: "Rekap Pengolahan Gempolin",
    kategori: "Operasional Timbangan KSM",
    frekuensi: "Mingguan",
    periodeLaporan: dataset.periodeLabel,
    waktuSumber: "-",
    waktuImpor: "-",
    status: summary.meta.source.available ? "mutakhir" : "perlu_pembaruan",
    keterangan: "",
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Rekap Pengolahan Gempolin" />

      <ImportActionBar
        title="Pembaruan Data Rekap Gempolin"
        defaultSubtitle={`Periode aktif: ${dataset.periodeLabel} · Siklus Pembaruan: Mingguan (WIB)`}
        buttonLabel="Impor Rekap Gempolin"
        successEntityLabel="Rekap pengolahan Gempolin"
        source={gempolinSource}
        datasetType="gempolin_recap"
      />

      <GempolinClient dataset={dataset} />
    </div>
  );
}
