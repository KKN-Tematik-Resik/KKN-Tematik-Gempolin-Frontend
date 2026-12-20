"use client";

import ComponentCard from "@/components/common/component-card";
import ComparisonCard from "@/components/shared/comparison-card";
import GempolinDailyTable from "@/components/shared/gempolin-daily-table";
import GempolinMonthlyTable from "@/components/shared/gempolin-monthly-table";
import GempolinOperationalBreakdown, {
  type GempolinStatusBar,
} from "@/components/shared/gempolin-operational-breakdown";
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
import type { GempolinBulananSummary, GempolinDataset } from "@/types/gempolin";
import { calculateDelta, formatNumber, formatPeriodeLabel, formatWeightKg } from "@/utils";
import React, { useMemo, useState } from "react";

export interface GempolinClientProps {
  dataset: GempolinDataset;
}

const UNAVAILABLE_FILTER_HINT = "Belum tersedia dari sumber data";

// Label filter yang belum didukung API; dipertahankan agar tata letak lengkap.
const METODE_PENGOLAHAN_LABELS: Record<string, string> = {
  komposting: "Komposting",
  maggot: "Biokonversi Maggot",
  daur_ulang: "Daur Ulang Pilah",
  residu: "Pengolahan Residu",
};

const JENIS_SAMPAH_LABELS: Record<string, string> = {
  organik: "Organik",
  anorganik: "Anorganik",
  lainnya: "Lainnya",
};

const FILTER_SELECT_CLASS =
  "h-9 w-full appearance-none bg-none rounded-lg border border-gray-200 bg-white ps-3 pe-9 text-xs font-medium text-gray-800 transition-colors focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

// BR-07: tanpa penyebut → null ("Data tidak tersedia"), bukan 0%.
const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 1000) / 10 : null);

export default function GempolinClient({ dataset }: GempolinClientProps) {
  const { setFilters, resetFilters, isPending } = useDashboardFilters();
  const {
    periode,
    bandingkan,
    periodeLabel,
    monthOptions,
    jenisSampah,
    wasteTypeOptions,
    wasteTypeFilterAvailable,
    totals,
    monthly,
    daily,
    perRt,
    composition,
    comparison,
  } = dataset;
  const canFilterWasteType = wasteTypeFilterAvailable && wasteTypeOptions.length > 0;

  // State untuk modal dialog rincian harian per bulan
  const [detailBulan, setDetailBulan] = useState<GempolinBulananSummary | null>(null);

  const bandingkanLabel = comparison ? formatPeriodeLabel(comparison.bandingkan) : "";
  // Selisih nol tidak diberi panah naik: kirim sublabel netral sebagai ganti tren.
  const trendProps = (main: number, other: number) => {
    const delta = calculateDelta(main, other);
    if (delta.absolute === 0) return { sublabel: `Tidak berubah vs ${bandingkanLabel}` };
    return {
      trend: {
        percentage: delta.percentage,
        isPositive: delta.absolute > 0,
        comparisonLabel: `vs ${bandingkanLabel}`,
      },
    };
  };

  const statusRequests: GempolinStatusBar[] = [
    {
      status: "terolah",
      label: "Selesai (Terolah)",
      count: totals?.processedRequestCount ?? null,
      persentase: totals ? pct(totals.processedRequestCount, totals.requestCount) : null,
    },
    // Status alur layanan belum dikirim API → tampil "Belum tersedia".
    { status: "diproses", label: "Sedang Diproses", count: null, persentase: null },
    { status: "menunggu", label: "Menunggu Penjemputan", count: null, persentase: null },
    { status: "ditolak", label: "Dibatalkan / Ditolak", count: null, persentase: null },
    {
      status: "belum_terolah",
      label: "Belum tercatat terolah",
      count: totals?.missingProcessedCount ?? null,
      persentase: totals ? pct(totals.missingProcessedCount, totals.requestCount) : null,
    },
  ];

  // Tren harian mengikuti bulan utama; tanpa bulan utama tampil seluruh riwayat.
  const chartHarian = useMemo(
    () => (periode ? daily.filter((d) => d.tanggal.startsWith(periode)) : daily),
    [daily, periode],
  );

  const detailDailyData = useMemo(
    () => (detailBulan ? daily.filter((d) => d.tanggal.startsWith(detailBulan.periode)) : []),
    [daily, detailBulan],
  );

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
                value={periode ?? ""}
                onChange={(e) =>
                  setFilters(
                    e.target.value ? { periode: e.target.value } : { periode: null, bandingkan: null },
                  )
                }
                disabled={isPending}
                className={FILTER_SELECT_CLASS}
              >
                <option value="">Seluruh periode</option>
                {monthOptions.map((b) => (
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
                value={bandingkan ?? ""}
                onChange={(e) => setFilters({ bandingkan: e.target.value || null })}
                disabled={isPending || !periode}
                className={FILTER_SELECT_CLASS}
              >
                <option value="">Tanpa pembanding</option>
                {monthOptions
                  .filter((b) => b.periode !== periode)
                  .map((b) => (
                    <option key={b.periode} value={b.periode}>
                      {b.label}
                    </option>
                  ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Filter Metode — nonaktif sampai API menyediakan dimensi ini */}
          <div className="flex items-center gap-2" title={UNAVAILABLE_FILTER_HINT}>
            <label
              htmlFor="filter-metode-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Metode:
            </label>
            <div className="relative">
              <select
                id="filter-metode-select"
                value="all"
                disabled
                aria-describedby="gempolin-filter-unavailable"
                className={FILTER_SELECT_CLASS}
              >
                <option value="all">Semua Metode</option>
                {Object.entries(METODE_PENGOLAHAN_LABELS).map(([key, text]) => (
                  <option key={key} value={key}>
                    {text}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          {/* Filter Jenis Sampah — dinamis dari /v1/admin/gempolin/options */}
          <div
            className="flex items-center gap-2"
            title={canFilterWasteType ? undefined : UNAVAILABLE_FILTER_HINT}
          >
            <label
              htmlFor="filter-jenis-select"
              className="whitespace-nowrap text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              Jenis Sampah:
            </label>
            <div className="relative">
              <select
                id="filter-jenis-select"
                value={jenisSampah ?? "all"}
                onChange={(e) =>
                  setFilters({ jenis: e.target.value === "all" ? null : e.target.value })
                }
                disabled={isPending || !canFilterWasteType}
                aria-describedby={canFilterWasteType ? undefined : "gempolin-filter-unavailable"}
                className={FILTER_SELECT_CLASS}
              >
                <option value="all">Semua Jenis</option>
                {canFilterWasteType
                  ? wasteTypeOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))
                  : Object.entries(JENIS_SAMPAH_LABELS).map(([key, text]) => (
                      <option key={key} value={key}>
                        {text}
                      </option>
                    ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
          <span id="gempolin-filter-unavailable" className="sr-only">
            {UNAVAILABLE_FILTER_HINT}
          </span>
        </div>

        {periode || jenisSampah ? (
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
          title={`Total Permintaan (${periodeLabel})`}
          value={totals?.requestCount ?? null}
          unit="request"
          icon={
            <TaskIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          {...(comparison
            ? trendProps(comparison.main.requestCount, comparison.other.requestCount)
            : {})}
        />

        <MetricCard
          title={`Jumlah Terolah (${periodeLabel})`}
          value={totals?.processedRequestCount ?? null}
          unit="request"
          icon={
            <CheckCircleIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          {...(comparison
            ? trendProps(
                comparison.main.processedRequestCount,
                comparison.other.processedRequestCount,
              )
            : {})}
        />

        <MetricCard
          title={`Total Berat Terolah (${periodeLabel})`}
          value={totals?.processedKg ?? null}
          unit="kg"
          sublabel="Berat terolah (admin). Dashboard publik menonjolkan berat terverifikasi."
          icon={
            <TrashBinIcon className="size-5 text-brand-600 dark:text-brand-400" />
          }
          {...(comparison
            ? trendProps(comparison.main.processedKg, comparison.other.processedKg)
            : {})}
        />
      </div>

      {/* Baris 2: Kartu Komparasi Antar-Periode (FR-28) */}
      <ComponentCard
        title="Perbandingan Antar-Periode"
        desc="Komparasi langsung performa operasional antara bulan utama dan bulan pembanding yang dipilih"
      >
        {comparison ? (
          <ComparisonCard
            currentLabel={periodeLabel}
            previousLabel={bandingkanLabel}
            currentValue={comparison.main.processedKg}
            previousValue={comparison.other.processedKg}
            unit="kg"
            currentRequest={comparison.main.requestCount}
            previousRequest={comparison.other.requestCount}
          />
        ) : (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            {bandingkan
              ? "Data tidak tersedia untuk perbandingan yang dipilih."
              : "Pilih bulan utama dan bulan pembanding untuk melihat perbandingan."}
          </p>
        )}
      </ComponentCard>

      {/* Baris 3: Request per Status (Read-Only), Rincian Metode Pengolahan, & Komposisi Sampah */}
      <GempolinOperationalBreakdown
        statusList={statusRequests}
        komposisiList={composition}
      />

      {/* Baris 4: Tren Harian Berat Terolah */}
      <ComponentCard
        title="Tren Harian Tonase Terolah"
        desc={`Distribusi harian berat sampah yang berhasil diolah pada periode ${periodeLabel} (WIB)`}
      >
        <GempolinTrendChart data={chartHarian} />
      </ComponentCard>

      {/* Baris 5: Rekap Komposisi & Total per Wilayah RW & RT */}
      <ComponentCard
        title={`Rekapitulasi per Wilayah (RW & RT) - ${periodeLabel}`}
        desc="Rincian permintaan dan tonase terolah per RW dan RT dengan verifikasi lapangan"
      >
        <GempolinRtTable data={perRt} />
      </ComponentCard>

      {/* Baris 6: Riwayat Rekapitulasi Bulanan */}
      <ComponentCard
        title="Riwayat Rekapitulasi Bulanan"
        desc="Rangkuman kinerja operasional pengolahan sampah Gempolin per bulan untuk seluruh riwayat yang tercatat"
      >
        <GempolinMonthlyTable
          data={monthly}
          activePeriode={periode ?? ""}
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
        <DialogContent className="max-h-9/10 overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pe-8 text-base font-semibold text-gray-900 dark:text-white">
              <CalendarIcon className="size-5 text-brand-600 dark:text-brand-400" />
              <span>Log Rincian Harian — {detailBulan?.label}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500 dark:text-gray-400">
              Total harian penjemputan dan pengolahan sampah tingkat kelurahan (WIB).
            </DialogDescription>
          </DialogHeader>

          {detailBulan ? (
            <div className="min-w-0 space-y-4">
              {/* Ringkasan Cepat Bulan Terpilih */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                    Total Permintaan
                  </span>
                  <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatNumber(detailBulan.totalRequest)} request
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                    Total Terolah
                  </span>
                  <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(detailBulan.totalTerolah)}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/40">
                  <span className="text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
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
