"use client";

import { useTheme } from "@/context/theme-context";
import type { ProcessingMethodMetric } from "@/types/public-dashboard";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import IndicatorHelp from "./indicator-help";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="flex h-60 w-full animate-pulse items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
      <span className="text-xs text-gray-400">
        Memuat grafik pengolahan per metode...
      </span>
    </div>
  ),
});

interface ProcessingMethodChartProps {
  available: boolean;
  methods: ProcessingMethodMetric[];
}

export default function ProcessingMethodChart({
  available,
  methods,
}: ProcessingMethodChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const totalWeightKg = methods.reduce((sum, m) => sum + m.weightKg, 0);
  const maxWeight = methods.reduce((max, m) => Math.max(max, m.weightKg), 0);

  const chartOptions: ApexOptions = {
    chart: {
      type: "bar",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
    },
    colors: [isDark ? "#34D399" : "#059669"],
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: "52%",
        borderRadius: 5,
        borderRadiusApplication: "end",
        dataLabels: { position: "top" },
      },
    },
    dataLabels: {
      enabled: true,
      textAnchor: "start",
      formatter: (val: number) => `${val.toLocaleString("id-ID")} kg`,
      offsetX: 8,
      style: {
        fontSize: "11px",
        fontWeight: 600,
        colors: [isDark ? "#F8FAFC" : "#0F172A"],
      },
    },
    grid: {
      borderColor: isDark ? "#1E293B" : "#F1F5F9",
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { right: 24 },
    },
    xaxis: {
      categories: methods.map((m) => m.method),
      max: maxWeight > 0 ? Math.ceil(maxWeight * 1.28) : undefined,
      labels: {
        formatter: (val: string) => `${Number(val).toLocaleString("id-ID")} kg`,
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
        style: {
          colors: isDark ? "#E2E8F0" : "#1E293B",
          fontSize: "11px",
          fontWeight: 500,
        },
      },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val: number, opts?: { dataPointIndex?: number }) => {
          const item =
            opts?.dataPointIndex !== undefined
              ? methods[opts.dataPointIndex]
              : undefined;
          const pct =
            totalWeightKg > 0 ? ((val / totalWeightKg) * 100).toFixed(1) : "0.0";
          const reqPart = item
            ? ` · ${item.requestCount.toLocaleString("id-ID")} request`
            : "";
          return `${val.toLocaleString("id-ID")} kg (${pct}%)${reqPart}`;
        },
      },
    },
  };

  const chartSeries = [
    {
      name: "Volume Pengolahan",
      data: methods.map((m) => m.weightKg),
    },
  ];

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-white">
          Pengolahan per Metode
        </h3>
        <IndicatorHelp
          title="Pengolahan per Metode"
          description="Distribusi agregat volume pengolahan sampah berdasarkan metode pengolahan pada wilayah dan periode terpilih."
        />
      </div>

      <div className="mt-4 flex-1">
        {!available ? (
          <div className="flex h-60 items-center justify-center text-xs text-gray-500 dark:text-gray-400">
            Data metode pengolahan belum tersedia dari sumber
          </div>
        ) : methods.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-xs text-gray-500 dark:text-gray-400">
            Data belum tersedia untuk rincian metode pengolahan.
          </div>
        ) : (
          <ReactApexChart
            options={chartOptions}
            series={chartSeries}
            type="bar"
            height={250}
          />
        )}
      </div>
    </div>
  );
}
