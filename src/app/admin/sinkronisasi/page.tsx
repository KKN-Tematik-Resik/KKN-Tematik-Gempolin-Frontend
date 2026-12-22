import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { getSourcesStatus } from "@/lib/api/report";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";
import { buildSinkronisasiDataset } from "@/lib/sinkronisasi-service";
import type { Metadata } from "next";
import SinkronisasiClient from "./components/sinkronisasi-client";

export const metadata: Metadata = {
  title: "Informasi Kemutakhiran dan Hasil Pembaruan | Gempolin Kelurahan Gempolsari",
  description:
    "Informasi kemutakhiran tiga sumber data dan riwayat audit log pembaruan sistem pengelolaan sampah Kelurahan Gempolsari",
};

export default async function SinkronisasiPage() {
  const token = await requireToken();
  const sources = await withAuthRedirect(getSourcesStatus(token));
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Informasi Kemutakhiran dan Hasil Pembaruan" />
      <SinkronisasiClient dataset={buildSinkronisasiDataset(sources, new Date().toISOString())} />
    </div>
  );
}
