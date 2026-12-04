import PageBreadcrumb from "@/components/common/page-breadcrumb";
import { sinkronisasiMockDataset } from "@/data/mock/sinkronisasi-data";
import type { Metadata } from "next";
import SinkronisasiClient from "./components/sinkronisasi-client";

export const metadata: Metadata = {
  title: "Informasi Kemutakhiran dan Hasil Pembaruan | Gempolin Kelurahan Gempolsari",
  description:
    "Informasi kemutakhiran tiga sumber data dan riwayat audit log pembaruan sistem pengelolaan sampah Kelurahan Gempolsari",
};

export default function SinkronisasiPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Informasi Kemutakhiran dan Hasil Pembaruan" />
      <SinkronisasiClient dataset={sinkronisasiMockDataset} />
    </div>
  );
}
