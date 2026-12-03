import PublicLayout from "@/layout/public-layout";
import {
  DEFAULT_PUBLIC_FILTER,
  getPublicDashboardOptions,
  queryPublicDashboardData,
} from "@/lib/public-dashboard-service";
import type { Metadata } from "next";
import PublicDashboardClientWrapper from "./components/public-dashboard/public-dashboard-client-wrapper";

export const metadata: Metadata = {
  title: "Dashboard Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Papan Informasi Agregat Pengelolaan Sampah Kelurahan Gempolsari, Kota Bandung",
};

// Server Component (Pre-Task Checklist #1: page.tsx wajib Server Component)
export default function PublicDashboardPage() {
  const initialViewModel = queryPublicDashboardData(DEFAULT_PUBLIC_FILTER);
  const options = getPublicDashboardOptions();

  return (
    <PublicLayout>
      <PublicDashboardClientWrapper
        initialViewModel={initialViewModel}
        options={options}
      />
    </PublicLayout>
  );
}
