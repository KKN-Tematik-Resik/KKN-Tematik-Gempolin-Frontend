import PageBreadcrumb from "@/components/common/page-breadcrumb";
import ImportActionBar from "@/components/sinkronisasi/import-action-bar";
import {
  getGempolinByRegion,
  getGempolinCompare,
  getGempolinSummary,
  getGempolinTrend,
} from "@/lib/api/report";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import { buildGempolinDataset, monthRange, parseGempolinParams } from "@/lib/gempolin-service";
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
  const { periode, bandingkan } = parseGempolinParams(sp);
  const range = periode ? monthRange(periode) : {};

  // Satu Promise.all tanpa waterfall; tren bulanan & harian selalu seluruh riwayat (kecil, dipakai tabel & modal).
  const [summary, monthly, daily, byRegion, compare] = await Promise.all([
    withAuthRedirect(getGempolinSummary(range, token)),
    withAuthRedirect(getGempolinTrend({ grain: "monthly" }, token)),
    withAuthRedirect(getGempolinTrend({ grain: "daily" }, token)),
    withAuthRedirect(getGempolinByRegion({ level: "rt", ...range }, token)),
    periode && bandingkan
      ? withAuthRedirect(
          getGempolinCompare(
            {
              ...range,
              compare_from: monthRange(bandingkan).from,
              compare_to: monthRange(bandingkan).to,
            },
            token,
          ),
        )
      : null,
  ]);
  const dataset = buildGempolinDataset({ summary, monthly, daily, byRegion, compare }, periode, bandingkan);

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
