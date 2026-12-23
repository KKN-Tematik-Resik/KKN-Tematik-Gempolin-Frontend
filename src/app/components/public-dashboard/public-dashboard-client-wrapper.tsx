"use client";

import GempolinMonthlyTable from "@/components/shared/gempolin-monthly-table";
import GempolinRtTable from "@/components/shared/gempolin-rt-table";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { AlertIcon } from "@/icons";
import { toFilterQuery } from "@/lib/filters/public-filter";
import { getPublicTableRows } from "@/lib/public-dashboard-service";
import type {
  PublicDashboardOptions,
  PublicDashboardViewModel,
  PublicFilterState,
} from "@/types/public-dashboard";
import { cn } from "@/utils";
import GempolinSummarySection from "./gempolin-summary-section";
import ParticipationSection from "./participation-section";
import ProcessingMethodChart from "./processing-method-chart";
import PublicFilterPanel from "./public-filter-panel";
import PublicTable from "./public-table";
import RtWasteBarChart from "./rt-waste-bar-chart";
import WasteCompositionDonutChart from "./waste-composition-donut-chart";

const FILTER_KEYS = ["mode", "tanggal", "minggu", "periode", "dari", "sampai", "rw", "rt", "objek", "aktivitas"];

interface PublicDashboardClientWrapperProps {
  filter: PublicFilterState;
  trendStart?: string | null;
  trendEnd?: string | null;
  viewModel: PublicDashboardViewModel;
  options: PublicDashboardOptions;
}

export default function PublicDashboardClientWrapper({
  filter,
  trendStart,
  trendEnd,
  viewModel,
  options,
}: PublicDashboardClientWrapperProps) {
  const { setFilters, isPending } = useDashboardFilters();
  const { perRt, monthly } = getPublicTableRows(viewModel.gempolin, filter);
  const tableKey = `${viewModel.scopeLabel}-${viewModel.periodLabel}`;

  // Filter hidup di URL: server merender ulang dengan data baru, UI lama tetap tampil selama transisi.
  const handleChangeFilter = (next: PublicFilterState) => {
    const q = toFilterQuery(next);
    setFilters(Object.fromEntries(FILTER_KEYS.map((k) => [k, q[k] ?? null])));
  };

  return (
    <div
      aria-busy={isPending}
      className={cn("space-y-6", isPending && "opacity-60 transition-opacity")}
    >
      <PublicFilterPanel
        filter={filter}
        periodLabel={viewModel.periodLabel}
        onChangeFilter={handleChangeFilter}
        options={options}
        freshnessMeta={{
          demografi: viewModel.demografi.meta,
          gempolin: viewModel.gempolin.meta,
        }}
      />

      {!viewModel.hasAnyData ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <AlertIcon className="size-4 shrink-0" />
          <span>Data tidak tersedia untuk filter yang dipilih.</span>
        </div>
      ) : null}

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
        trendStart={trendStart}
        trendEnd={trendEnd}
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
          available={viewModel.gempolin.available && viewModel.gempolin.processingMethodAvailable}
          methods={viewModel.gempolin.metodeBreakdown}
        />
      </div>

      {/* Baris 4 Data: Total Sampah per RT (FR-05) */}
      <RtWasteBarChart
        available={viewModel.gempolin.available}
        activeRt={filter.rt === "all" ? undefined : `RT ${filter.rt}`}
        rtItems={filter.rw === "all" ? viewModel.gempolin.rtBreakdown :
          viewModel.gempolin.rtBreakdown.filter((item) => item.rw === `RW ${filter.rw}`)}
      />

      <PublicTable
        key={`rt-${tableKey}`}
        id="rekap-rt"
        title="Rekap Gempolin per RT"
        caption={
          <>
            <span>{viewModel.scopeLabel}</span> · <span>{viewModel.periodLabel}</span>
          </>
        }
        entity="RT"
        rows={perRt}
      >
        {(rows) => <GempolinRtTable data={rows} publicView />}
      </PublicTable>
      <PublicTable
        key={`monthly-${tableKey}`}
        title="Rekap Bulanan Gempolin"
        caption={
          <>
            <span>{viewModel.scopeLabel}</span> · <span>Berdasarkan tanggal diolah (WIB)</span>
          </>
        }
        entity="bulan"
        rows={monthly}
      >
        {(rows) => (
          <GempolinMonthlyTable
            data={rows}
            publicView
            activePeriode={filter.periodMode === "bulanan" ? filter.selectedMonth : undefined}
          />
        )}
      </PublicTable>
    </div>
  );
}
