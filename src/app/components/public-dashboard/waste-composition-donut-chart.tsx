"use client";

import { useTheme } from "@/context/theme-context";
import { formatPercentage } from "@/utils/calculations";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import IndicatorHelp from "./indicator-help";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full animate-pulse items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
      <span className="text-xs text-gray-400">
        Memuat grafik komposisi sampah...
      </span>
    </div>
  ),
});

interface WasteCompositionDonutChartProps {
  available: boolean;
  organikKg: number | null;
  nonOrganikKg: number | null;
}

export default function WasteCompositionDonutChart({
  available,
  organikKg,
  nonOrganikKg,
}: WasteCompositionDonutChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const org = organikKg ?? 0;
  const nonOrg = nonOrganikKg ?? 0;
  const totalKg = org + nonOrg;
  const hasValues = available && organikKg !== null && nonOrganikKg !== null;

  const organikPct = formatPercentage(totalKg > 0 ? (org / totalKg) * 100 : null);
  const nonOrganikPct = formatPercentage(totalKg > 0 ? (nonOrg / totalKg) * 100 : null);

  const chartOptions: ApexOptions = {
    chart: {
      type: "donut",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
    },
    colors: [
      isDark ? "#34D399" : "#059669",
      isDark ? "#38BDF8" : "#0284C7",
    ],
    labels: ["Organik", "Non-organik"],
    stroke: {
      show: true,
      colors: [isDark ? "#111827" : "#FFFFFF"],
      width: 2.5,
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      custom: function ({ seriesIndex }: { seriesIndex: number }) {
        const isOrganik = seriesIndex === 0;
        const color = isOrganik
          ? isDark
            ? "#34D399"
            : "#059669"
          : isDark
            ? "#38BDF8"
            : "#0284C7";
        const label = isOrganik ? "Organik" : "Non-organik";
        const val = isOrganik ? org : nonOrg;
        const pct = isOrganik ? organikPct : nonOrganikPct;

        const titleColor = isDark ? "#cbd5e1" : "#334155";
        const labelColor = isDark ? "#94a3b8" : "#475569";
        const valColor = isDark ? "#f8fafc" : "#0f172a";

        return `
          <div style="padding: 8px 12px 10px 12px; font-family: Outfit, sans-serif;">
            <div style="font-size: 11px; font-weight: 600; color: ${titleColor}; line-height: 1.3;">
              Komposisi Sampah Masuk
            </div>
            <div style="margin-top: 5px; display: flex; align-items: center; gap: 7px; font-size: 12px; line-height: 1.3; white-space: nowrap;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background-color: ${color}; flex-shrink: 0; display: inline-block;"></span>
              <span style="color: ${labelColor};">${label}:</span>
              <span style="font-weight: 600; color: ${valColor};">${val.toLocaleString("id-ID")} kg (${pct})</span>
            </div>
          </div>
        `;
      },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "72%",
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: "11px",
              fontWeight: 500,
              color: isDark ? "#CBD5E1" : "#475569",
              offsetY: -3,
            },
            value: {
              show: true,
              fontSize: "17px",
              fontWeight: "700",
              fontFamily: "Outfit, sans-serif",
              color: isDark ? "#F8FAFC" : "#0F172A",
              offsetY: 5,
              formatter: (val: string) =>
                `${Number(val).toLocaleString("id-ID")} kg`,
            },
            total: {
              show: true,
              label: "Total Masuk",
              fontSize: "11px",
              fontWeight: 600,
              color: isDark ? "#CBD5E1" : "#475569",
              formatter: () => `${totalKg.toLocaleString("id-ID")} kg`,
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
    legend: { show: false },
  };

  const chartSeries = totalKg > 0 ? [org, nonOrg] : [0, 0];

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-white">
          Komposisi Sampah Masuk
        </h3>
        <IndicatorHelp
          title="Komposisi Sampah Masuk"
          description="Perbandingan berat sampah masuk kategori organik dan non-organik beserta persentasenya."
          formula="(Berat Kategori / Total Sampah Masuk) × 100%"
        />
      </div>

      <div className="mt-5 flex flex-1 flex-col items-center justify-center">
        {!hasValues ? (
          <div className="flex h-56 w-full items-center justify-center text-xs text-gray-500 dark:text-gray-400">
            Data belum tersedia
          </div>
        ) : totalKg === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="text-2xl font-bold text-gray-900 tabular-nums dark:text-white">
              0 kg
            </span>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Total sampah masuk tercatat 0 kg pada filter ini.
            </p>
          </div>
        ) : (
          <>
            <div className="relative w-full max-w-[270px]">
              <ReactApexChart
                options={chartOptions}
                series={chartSeries}
                type="donut"
                height={240}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span className="text-gray-600 dark:text-gray-300">Organik</span>
                <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                  {organikPct} ({org.toLocaleString("id-ID")} kg)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600 dark:bg-sky-400" />
                <span className="text-gray-600 dark:text-gray-300">
                  Non-organik
                </span>
                <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                  {nonOrganikPct} ({nonOrg.toLocaleString("id-ID")} kg)
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
