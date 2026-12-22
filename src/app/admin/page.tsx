import type { Metadata } from "next";

import AdminWelcomeHeader from "./components/admin-welcome-header";
import DataQualityOverviewCard from "./components/data-quality-overview-card";
import DataSourceStatusCards from "./components/data-source-status-cards";
import OperationalMetricsCards from "./components/operational-metrics-cards";
import RtMonitoringSection from "./components/rt-monitoring-section";

import { buildAdminDashboard } from "@/lib/admin-dashboard-service";
import {
  getDemographyParticipation,
  getGempolinByRegion,
  getSourcesStatus,
  getSummary,
} from "@/lib/api/report";
import { ApiError } from "@/lib/api/client";
import { requireToken, withAuthRedirect } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Dashboard Internal Admin | Gempolin Kelurahan Gempolsari",
  description:
    "Monitoring Operasional, Status Integrasi Sumber Data, dan Kelengkapan Data Wilayah Kelurahan Gempolsari",
};

/** Satu endpoint gagal → null (ditandai `failed` oleh service) agar bagian lain tetap tampil (NFR-22); 401 tetap ke login. */
async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await withAuthRedirect(promise);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export default async function AdminDashboardPage() {
  const token = await requireToken();
  const [summary, sources, demographyRt, gempolinRt] = await Promise.all([
    optional(getSummary({}, token)),
    optional(getSourcesStatus(token)),
    optional(getDemographyParticipation({ level: "rt" }, token)),
    optional(getGempolinByRegion({ level: "rt" }, token)),
  ]);
  const { metrics, statuses, rows, failed } = buildAdminDashboard({ summary, sources, demographyRt, gempolinRt });

  return (
    <div className="space-y-6">
      {/* Header Sambutan, Periode Aktif & Akses Cepat */}
      <AdminWelcomeHeader
        lastImportDate={metrics.lastImportDate}
      />

      {/* Baris 1: 4 Kartu Metrik Operasional & Kualitas Data */}
      <OperationalMetricsCards metrics={metrics} failed={failed} />

      {/* Baris 2: Status Sumber Data (Kiri) + Kelengkapan & Partisipasi Wilayah (Kanan) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <DataSourceStatusCards statuses={statuses} failed={failed.sources} />
        </div>
        <div className="xl:col-span-5">
          <DataQualityOverviewCard rows={rows} failed={failed.demography} />
        </div>
      </div>

      {/* Baris 3: Tabel Pemantauan Data Wilayah per RW & RT */}
      <RtMonitoringSection initialData={rows} failed={failed} />
    </div>
  );
}
