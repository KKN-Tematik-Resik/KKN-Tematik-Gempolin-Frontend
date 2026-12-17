import PublicLayout from "@/layout/public-layout";
import type { SearchParams } from "@/lib/filters/public-filter";
import type { Metadata } from "next";
import { Suspense } from "react";
import PublicDashboardData from "./components/public-dashboard/public-dashboard-data";
import PublicDashboardSkeleton from "./components/public-dashboard/public-dashboard-skeleton";

export const metadata: Metadata = {
  title: "Dashboard Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Papan Informasi Agregat Pengelolaan Sampah Kelurahan Gempolsari, Kota Bandung",
};

// Server Component (Pre-Task Checklist #1: page.tsx wajib Server Component)
export default function PublicDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <PublicLayout>
      <Suspense fallback={<PublicDashboardSkeleton />}>
        <PublicDashboardData searchParams={searchParams} />
      </Suspense>
    </PublicLayout>
  );
}
