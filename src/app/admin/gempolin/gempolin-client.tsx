"use client";

import ComponentCard from "@/components/common/component-card";
import ComparisonCard from "@/components/shared/comparison-card";
import GempolinDailyTable from "@/components/shared/gempolin-daily-table";
import GempolinMonthlyTable from "@/components/shared/gempolin-monthly-table";
import GempolinOperationalBreakdown from "@/components/shared/gempolin-operational-breakdown";
import GempolinRtTable from "@/components/shared/gempolin-rt-table";
import GempolinTrendChart from "@/components/shared/gempolin-trend-chart";
import MetricCard from "@/components/shared/metric-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import {
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  FilterIcon,
  TaskIcon,
  TrashBinIcon,
} from "@/icons";
import type {
  GempolinBulananSummary,
  GempolinMockData,
} from "@/types/gempolin";
import { calculateDelta, formatNumber, formatWeightKg } from "@/utils";
import React, { useMemo, useState } from "react";
import {
  aggregateKomposisiFromHarian,
  aggregateMetodeFromHarian,
  aggregateRtFromHarian,
  filterHarian,
  getDailyDataForMonth,
  getStatusRequestsForTotal,
  JENIS_SAMPAH_LABELS,
  METODE_PENGOLAHAN_LABELS,
} from "./mock-data";

export interface GempolinClientProps {
  initialData: GempolinMockData;
}

const FILTER_SELECT_CLASS =
  "h-9 w-full appearance-none bg-none rounded-lg border border-gray-200 bg-white ps-3 pe-9 text-xs font-medium text-gray-800 transition-colors focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

export default function GempolinClient({ initialData }: GempolinClientProps) {
  const { getFilter, setFilters, resetFilters, isPending } =
    useDashboardFilters();

  const { riwayatBulanan, harian } = initialData;

  // State untuk modal dialog rincian harian per bulan
  const [detailBulan, setDetailBulan] = useState<GempolinBulananSummary | null>(
    null,
  );

  // State pilihan bulan khusus untuk grafik tren harian (terpisah mandiri)
  const [chartPeriode, setChartPeriode] = useState<string>(
    initialData.periode.periode,
  );

  // Baca pilihan filter dari URL (Single Source of Truth)
  const defaultPeriode = initialData.periode.periode;
  const defaultBandingkan = initialData.periodeSebelumnya.periode;

  const selectedPeriode = getFilter("periode", defaultPeriode);
  const selectedBandingkan = getFilter("bandingkan", defaultBandingkan);
  const selectedMetode = getFilter("metode", "all");
  const selectedJenis = getFilter("jenis", "all");

  // Ambil objek rekap bulanan yang sesuai dengan filter
  const currentBulanan = useMemo(() => {
    return (
      riwayatBulanan.find((b) => b.periode === selectedPeriode) ??
      riwayatBulanan[riwayatBulanan.length - 1] ??
      initialData.periode
    );
  }, [riwayatBulanan, selectedPeriode, initialData.periode]);

  const previousBulanan = useMemo(() => {
    return (
      riwayatBulanan.find((b) => b.periode === selectedBandingkan) ??
      initialData.periodeSebelumnya
    );
  }, [riwayatBulanan, selectedBandingkan, initialData.periodeSebelumnya]);

  // Terapkan filter metode pengolahan & jenis sampah pada data harian bulan aktif
  const filteredHarianBulanAktif = useMemo(() => {
    const monthlyBase = getDailyDataForMonth(currentBulanan.periode, harian);
    return filterHarian(monthlyBase, selectedMetode, selectedJenis);
  }, [currentBulanan.periode, harian, selectedMetode, selectedJenis]);

  // Agregasi turunan untuk komponen RT, metode pengolahan, komposisi, dan status
  const filteredPerRt = useMemo(() => {
    return aggregateRtFromHarian(filteredHarianBulanAktif);
  }, [filteredHarianBulanAktif]);

  const metodeBreakdown = useMemo(() => {
    return aggregateMetodeFromHarian(filteredHarianBulanAktif);
  }, [filteredHarianBulanAktif]);

  const komposisiBreakdown = useMemo(() => {
    return aggregateKomposisiFromHarian(filteredHarianBulanAktif);
  }, [filteredHarianBulanAktif]);

  const statusRequests = useMemo(() => {
    const baseTotal =
      selectedMetode === "all" && selectedJenis === "all"
        ? currentBulanan.totalRequest
        : filteredHarianBulanAktif.reduce((s, i) => s + i.requestCount, 0);
    return getStatusRequestsForTotal(baseTotal);
  }, [
    currentBulanan.totalRequest,
    filteredHarianBulanAktif,
    selectedMetode,
    selectedJenis,
  ]);

  // Jumlah terolah dalam satuan request (status selesai) & prev
  const currentTerolahRequest = useMemo(() => {
    return statusRequests.find((s) => s.status === "selesai")?.count ?? 0;
  }, [statusRequests]);

  const prevTerolahRequest = useMemo(() => {
    const prevStatuses = getStatusRequestsForTotal(previousBulanan.totalRequest);
    return prevStatuses.find((s) => s.status === "selesai")?.count ?? 0;
  }, [previousBulanan.totalRequest]);

  // Kalkulasi tren delta antar-periode
  const requestTrend = useMemo(() => {
    return calculateDelta(
      currentBulanan.totalRequest,
      previousBulanan.totalRequest,
    );
  }, [currentBulanan.totalRequest, previousBulanan.totalRequest]);

  const terolahRequestTrend = useMemo(() => {
    return calculateDelta(currentTerolahRequest, prevTerolahRequest);
  }, [currentTerolahRequest, prevTerolahRequest]);

  const tonaseTrend = useMemo(() => {
    return calculateDelta(
      currentBulanan.totalTerolah,
      previousBulanan.totalTerolah,
    );
  }, [currentBulanan.totalTerolah, previousBulanan.totalTerolah]);

  // Data harian khusus untuk grafik tren harian (independen + ikut filter metode/jenis)
  const chartHarian = useMemo(() => {
    const monthData = getDailyDataForMonth(chartPeriode, harian);
    return filterHarian(monthData, selectedMetode, selectedJenis);
  }, [chartPeriode, harian, selectedMetode, selectedJenis]);

  const chartBulananLabel = useMemo(() => {
    return (
      riwayatBulanan.find((b) => b.periode === chartPeriode)?.label ??
      chartPeriode
    );
  }, [riwayatBulanan, chartPeriode]);

  // Data harian untuk bulan yang dibuka di modal dialog
  const detailDailyData = useMemo(() => {
    if (!detailBulan) return [];
    const monthData = getDailyDataForMonth(detailBulan.periode, harian);
    return filterHarian(monthData, selectedMetode, selectedJenis);
  }, [detailBulan, harian, selectedMetode, selectedJenis]);

  const isFiltered =
    selectedPeriode !== defaultPeriode ||
    selectedBandingkan !== defaultBandingkan ||
    selectedMetode !== "all" ||
    selectedJenis !== "all";

  return (
    <div className="space-y-6">
      {/* Panel Filter Periode, Metode Pengolahan, dan Jenis Sampah */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs xl:flex-row xl:items-center xl:justify-between dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
          {/* Bulan Utama */}
          <div className="flex items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <CalendarIcon className="size-4" />
            </span>
            <label
              htmlFor="filter-periode-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Bulan Utama:
            </label>
            <div className="relative">
              <select
                id="filter-periode-select"
                value={selectedPeriode}
                onChange={(e) => setFilters({ periode: e.target.value })}
                disabled={isPending}
                className={FILTER_SELECT_CLASS}
              >
                {riwayatBulanan.map((b) => (
                  <option key={b.periode} value={b.periode}>
                    {b.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Bulan Pembanding */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-bandingkan-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Bandingkan:
            </label>
            <div className="relative">
              <select
                id="filter-bandingkan-select"
                value={selectedBandingkan}
                onChange={(e) => setFilters({ bandingkan: e.target.value })}
                disabled={isPending}
                className={FILTER_SELECT_CLASS}
              >
                {riwayatBulanan.map((b) => (
                  <option key={b.periode} value={b.periode}>
                    {b.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Filter Metode Pengolahan */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-metode-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Metode:
            </label>
            <div className="relative">
              <select
                id="filter-metode-select"
                value={selectedMetode}
                onChange={(e) => setFilters({ metode: e.target.value })}
                disabled={isPending}
                className={FILTER_SELECT_CLASS}
              >
                <option value="all">Semua Metode</option>
                {Object.entries(METODE_PENGOLAHAN_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Filter Jenis Sampah */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-jenis-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Jenis Sampah:
            </label>
            <div className="relative">
              <select
                id="filter-jenis-select"
                value={selectedJenis}
                onChange={(e) => setFilters({ jenis: e.target.value })}
                disabled={isPending}
                className={FILTER_SELECT_CLASS}
              >
                <option value="all">Semua Jenis</option>
                {Object.entries(JENIS_SAMPAH_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>

        {isFiltered ? (
          <button
            type="button"
            onClick={() => resetFilters()}
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-lg border border-gray-200 bg-transparent px-3 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500 xl:self-auto dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <FilterIcon className="size-3.5" />
            <span>Reset Filter</span>
          </button>
        ) : null}
      </div>

      {/* Baris 1: 3 KPI Cards Dinamis Sesuai Bulan Terpilih (Total Request, Jumlah Terolah [request], Total Berat Terolah [kg]) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6">
        <MetricCard
          title={`Total Permintaan (${currentBulanan.label})`}
          value={currentBulanan.totalRequest}
          unit="request"
          icon={
            <TaskIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          trend={{
            percentage: requestTrend.percentage,
            isPositive: requestTrend.absolute >= 0,
            comparisonLabel: `vs ${previousBulanan.label}`,
          }}
        />

        <MetricCard
          title={`Jumlah Terolah (${currentBulanan.label})`}
          value={currentTerolahRequest}
          unit="request"
          icon={
            <CheckCircleIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          trend={{
            percentage: terolahRequestTrend.percentage,
            isPositive: terolahRequestTrend.absolute >= 0,
            comparisonLabel: `vs ${previousBulanan.label}`,
          }}
        />

        <MetricCard
          title={`Total Berat Terolah (${currentBulanan.label})`}
          value={currentBulanan.totalTerolah}
          unit="kg"
          icon={
            <TrashBinIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          trend={{
            percentage: tonaseTrend.percentage,
            isPositive: tonaseTrend.absolute >= 0,
            comparisonLabel: `vs ${previousBulanan.label}`,
          }}
        />
      </div>

      {/* Baris 2: Kartu Komparasi Antar-Periode (FR-28) */}
      <ComponentCard
        title="Perbandingan Antar-Periode"
        desc="Komparasi langsung performa operasional antara bulan utama dan bulan pembanding yang dipilih"
      >
        <ComparisonCard
          currentLabel={currentBulanan.label}
          previousLabel={previousBulanan.label}
          currentValue={currentBulanan.totalTerolah}
          previousValue={previousBulanan.totalTerolah}
          unit="kg"
          currentRequest={currentBulanan.totalRequest}
          previousRequest={previousBulanan.totalRequest}
        />
      </ComponentCard>

      {/* Baris 3: Request per Status (Read-Only), Rincian Metode Pengolahan, & Komposisi Sampah */}
      <GempolinOperationalBreakdown
        statusList={statusRequests}
        metodeList={metodeBreakdown}
        komposisiList={komposisiBreakdown}
      />

      {/* Baris 4: Tren Harian Berat Terolah */}
      <ComponentCard
        title="Tren Harian Tonase Terolah"
        desc={`Distribusi harian berat sampah yang berhasil diolah pada periode ${chartBulananLabel} (WIB)`}
        headerAction={
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <CalendarIcon className="size-4" />
            </span>
            <div className="relative">
              <select
                id="chart-periode-select"
                aria-label="Pilih Bulan Tren Harian"
                value={chartPeriode}
                onChange={(e) => setChartPeriode(e.target.value)}
                className={FILTER_SELECT_CLASS}
              >
                {riwayatBulanan.map((b) => (
                  <option key={b.periode} value={b.periode}>
                    {b.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        }
      >
        <GempolinTrendChart data={chartHarian} />
      </ComponentCard>

      {/* Baris 5: Rekap Komposisi & Total per Wilayah RW & RT */}
      <ComponentCard
        title={`Komposisi & Rekapitulasi per Wilayah (RW & RT) - ${currentBulanan.label}`}
        desc="Rincian permintaan, komposisi jenis sampah, dan tonase terolah per RW dan RT dengan verifikasi lapangan"
      >
        <GempolinRtTable data={filteredPerRt} />
      </ComponentCard>

      {/* Baris 6: Riwayat Rekapitulasi Bulanan */}
      <ComponentCard
        title="Riwayat Rekapitulasi Bulanan"
        desc="Rangkuman kinerja operasional pengolahan sampah Gempolin per periode bulanan 1 tahun terakhir"
      >
        <GempolinMonthlyTable
          data={riwayatBulanan}
          activePeriode={selectedPeriode}
          onSelectDetail={(bulan) => setDetailBulan(bulan)}
        />
      </ComponentCard>

      {/* Modal Dialog Rincian Harian per Bulan */}
      <Dialog
        open={Boolean(detailBulan)}
        onOpenChange={(open) => {
          if (!open) setDetailBulan(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
              <CalendarIcon className="size-5 text-brand-600 dark:text-brand-400" />
              <span>Log Rincian Harian — {detailBulan?.label}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500 dark:text-gray-400">
              Catatan detail operasional penjemputan dan pengolahan sampah harian per wilayah RT.
            </DialogDescription>
          </DialogHeader>

          {detailBulan ? (
            <div className="space-y-4">
              {/* Ringkasan Cepat Bulan Terpilih */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-[11px] font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                    Total Permintaan
                  </span>
                  <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatNumber(detailBulan.totalRequest)} request
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-[11px] font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                    Total Terolah
                  </span>
                  <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(detailBulan.totalTerolah)}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-[11px] font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                    Berat Verifikasi
                  </span>
                  <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(
                      detailBulan.totalVerifikasi ?? detailBulan.totalTerolah,
                    )}
                  </p>
                </div>
              </div>

              {/* Tabel Detail Harian */}
              <GempolinDailyTable data={detailDailyData} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
