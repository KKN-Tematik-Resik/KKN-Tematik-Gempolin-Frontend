"use client";

import { useTheme } from "@/context/theme-context";
import type { PublicTrendPoint } from "@/types/public-dashboard";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import IndicatorHelp from "./indicator-help";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="flex h-52 w-full animate-pulse items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
      <span className="text-xs text-gray-400">Memuat grafik tren...</span>
    </div>
  ),
});

interface GempolinSummarySectionProps {
  available: boolean;
  totalRequests: number | null;
  verifiedWeightKg: number | null;
  processedRequests: number | null;
  trendPoints: PublicTrendPoint[];
}

export default function GempolinSummarySection({
  available,
  totalRequests,
  verifiedWeightKg,
  processedRequests,
  trendPoints,
}: GempolinSummarySectionProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const chartOptions: ApexOptions = {
    chart: {
      type: "area",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
      zoom: { enabled: false },
    },
    colors: [isDark ? "#34D399" : "#059669"],
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.3,
        opacityTo: 0.03,
        stops: [0, 100],
      },
    },
    stroke: { curve: "smooth", width: 2.5 },
    grid: {
      borderColor: isDark ? "#1E293B" : "#F1F5F9",
      yaxis: { lines: { show: true } },
      xaxis: { lines: { show: false } },
    },
    xaxis: {
      categories: trendPoints.map((t) => t.label),
      labels: {
        style: {
          colors: isDark ? "#CBD5E1" : "#475569",
          fontSize: "11px",
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (val: number) =>
          val >= 1000
            ? `${(val / 1000).toFixed(1)}t`
            : `${Math.round(val)} kg`,
        style: {
          colors: isDark ? "#CBD5E1" : "#475569",
          fontSize: "11px",
        },
      },
    },
    dataLabels: { enabled: false },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val: number, opts?: { dataPointIndex?: number }) => {
          const point =
            opts?.dataPointIndex !== undefined
              ? trendPoints[opts.dataPointIndex]
              : undefined;
          const reqPart = point
            ? ` · ${point.processedRequests.toLocaleString("id-ID")} request terolah`
            : "";
          return `${val.toLocaleString("id-ID")} kg terverifikasi${reqPart}`;
        },
      },
    },
  };

  const chartSeries = [
    {
      name: "Berat Terverifikasi (kg)",
      data: trendPoints.map((t) => t.verifiedKg),
    },
  ];

  const kpis = [
    {
      label: "Jumlah Request",
      value: totalRequests,
      unit: "request",
      helpTitle: "Jumlah Request Gempolin",
      helpDesc:
        "Total permintaan layanan pengolahan sampah Gempolin pada wilayah dan periode (WIB) terpilih.",
      accent: false,
    },
    {
      label: "Berat Terverifikasi",
      value: verifiedWeightKg,
      unit: "kg",
      helpTitle: "Berat Terverifikasi (kg)",
      helpDesc:
        "Berat sampah terverifikasi timbangan Gempolin. Angka ini berbeda makna dari partisipasi mandiri warga.",
      accent: true,
    },
    {
      label: "Jumlah Terolah",
      value: processedRequests,
      unit: "request",
      helpTitle: "Jumlah Terolah (request)",
      helpDesc:
        "Jumlah permintaan layanan Gempolin yang telah selesai diolah pada tanggal diolah (WIB).",
      accent: false,
    },
  ];

  return (
    <section
      aria-label="Rekap Pengolahan Gempolin"
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
        <h2 className="text-base font-bold text-gray-900 sm:text-lg dark:text-white">
          Layanan Gempolin
        </h2>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          Data operasional layanan (WIB), terpisah dari partisipasi mandiri warga
        </p>
      </div>

      {!available ? (
        <div className="mt-5 rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
          Data belum tersedia untuk layanan Gempolin pada periode ini.
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 divide-y divide-gray-100 border-b border-gray-100 pb-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-gray-800 dark:border-gray-800">
            {kpis.map((kpi, idx) => (
              <div
                key={kpi.label}
                className={
                  idx === 0
                    ? "pb-3 sm:pe-6 sm:pb-0"
                    : idx === 1
                      ? "py-3 sm:px-6 sm:py-0"
                      : "pt-3 sm:ps-6 sm:pt-0"
                }
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {kpi.label}
                  </span>
                  <IndicatorHelp
                    title={kpi.helpTitle}
                    description={kpi.helpDesc}
                  />
                </div>
                {kpi.value === null ? (
                  <p className="mt-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                    Data belum tersedia
                  </p>
                ) : (
                  <p
                    className={`mt-1 text-2xl font-bold tabular-nums sm:text-3xl ${
                      kpi.accent
                        ? "text-brand-600 dark:text-brand-400"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    {kpi.value.toLocaleString("id-ID")}{" "}
                    <span className="text-xs font-normal text-gray-400">
                      {kpi.unit}
                    </span>
                  </p>
                )}
              </div>
            ))}
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                Tren Pengolahan
              </h3>
              <IndicatorHelp
                title="Tren Pengolahan Gempolin"
                description="Grafik berat sampah terverifikasi (kg) per periode; arahkan kursor ke titik grafik untuk melihat jumlah request terolah."
              />
            </div>

            {trendPoints.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                Data belum tersedia
              </div>
            ) : (
              <ReactApexChart
                options={chartOptions}
                series={chartSeries}
                type="area"
                height={210}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
