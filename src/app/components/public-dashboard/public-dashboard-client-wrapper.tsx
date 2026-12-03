"use client";

import { AlertIcon } from "@/icons";
import {
  DEFAULT_PUBLIC_FILTER,
  queryPublicDashboardData,
} from "@/lib/public-dashboard-service";
import type {
  PublicDashboardOptions,
  PublicDashboardViewModel,
  PublicFilterState,
} from "@/types/public-dashboard";
import { useMemo, useState } from "react";
import GempolinSummarySection from "./gempolin-summary-section";
import ParticipationSection from "./participation-section";
import ProcessingMethodChart from "./processing-method-chart";
import PublicFilterPanel from "./public-filter-panel";
import RtWasteBarChart from "./rt-waste-bar-chart";
import WasteCompositionDonutChart from "./waste-composition-donut-chart";

interface PublicDashboardClientWrapperProps {
  initialViewModel: PublicDashboardViewModel;
  options: PublicDashboardOptions;
}

export default function PublicDashboardClientWrapper({
  initialViewModel,
  options,
}: PublicDashboardClientWrapperProps) {
  const [filter, setFilter] = useState<PublicFilterState>(DEFAULT_PUBLIC_FILTER);

  const viewModel = useMemo(() => {
    if (filter === DEFAULT_PUBLIC_FILTER) {
      return initialViewModel;
    }
    return queryPublicDashboardData(filter);
  }, [filter, initialViewModel]);

  return (
    <div className="space-y-6">
      <PublicFilterPanel
        filter={filter}
        onChangeFilter={setFilter}
        options={options}
        freshnessMeta={{
          demografi: viewModel.demografi.meta,
          gempolin: viewModel.gempolin.meta,
        }}
      />

      {!viewModel.hasAnyData && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <AlertIcon className="size-4 shrink-0" />
          <span>Data tidak tersedia untuk filter yang dipilih.</span>
        </div>
      )}

      {/* Baris 1 Data: Partisipasi Warga */}
      <ParticipationSection
        available={viewModel.demografi.available}
        totalRumah={viewModel.demografi.totalRumah}
        totalKk={viewModel.demografi.totalKk}
        totalWarga={viewModel.demografi.totalWarga}
        indicators={viewModel.demografi.indicators}
        objek={filter.objek}
        aktivitas={filter.aktivitas}
      />

      {/* Baris 2 Data: Layanan Gempolin (Terpisah sesuai BR-03) */}
      <GempolinSummarySection
        available={viewModel.gempolin.available}
        totalRequests={viewModel.gempolin.totalRequests}
        verifiedWeightKg={viewModel.gempolin.verifiedWeightKg}
        processedRequests={viewModel.gempolin.processedRequests}
        trendPoints={viewModel.gempolin.trendPoints}
      />

      {/* Baris 3 Data: Komposisi & Pengolahan per Metode (FR-05) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WasteCompositionDonutChart
          available={viewModel.gempolin.available}
          organikKg={viewModel.gempolin.organikKg}
          nonOrganikKg={viewModel.gempolin.nonOrganikKg}
        />
        <ProcessingMethodChart
          available={viewModel.gempolin.available}
          methods={viewModel.gempolin.metodeBreakdown}
        />
      </div>

      {/* Baris 4 Data: Total Sampah per RT (FR-05) */}
      <RtWasteBarChart
        available={viewModel.gempolin.available}
        rtItems={viewModel.gempolin.rtBreakdown}
      />
    </div>
  );
}
