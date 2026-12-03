"use client";

import { Badge } from "@/components/ui/badge";
import type { BankSampahMonthlyPoint } from "@/types/bank-sampah";
import { formatNumber, formatWeightKg } from "@/utils";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { useMemo } from "react";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="h-72 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
  ),
});

export interface MonthlyBarChartProps {
  data: BankSampahMonthlyPoint[];
  activePeriode: string;
}

export default function MonthlyBarChart({
  data,
  activePeriode,
}: MonthlyBarChartProps) {
  const hasAnyData = useMemo(
    () =>
      data.some(
        (point) =>
          typeof point.totalBeratKg === "number" &&
          !Number.isNaN(point.totalBeratKg),
      ),
    [data],
  );

  const categories = useMemo(
    () => data.map((point) => point.labelSingkat),
    [data],
  );

  const barColors = useMemo(
    () =>
      data.map((point) =>
        point.periode === activePeriode ? "#059669" : "#94A3B8",
      ),
    [data, activePeriode],
  );

  const series = useMemo(
    () => [
      {
        name: "Sampah Terpilah (kg)",
        data: data.map((point) => point.totalBeratKg),
      },
    ],
    [data],
  );

  const options: ApexOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        height: 300,
        toolbar: { show: false },
        zoom: { enabled: false },
        fontFamily: "inherit",
      },
      colors: barColors,
      plotOptions: {
        bar: {
          distributed: true,
          columnWidth: "46%",
          borderRadius: 6,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: {
        enabled: false,
      },
      grid: {
        borderColor: "rgba(156, 163, 175, 0.2)",
        strokeDashArray: 4,
        yaxis: {
          lines: { show: true },
        },
        xaxis: {
          lines: { show: false },
        },
      },
      xaxis: {
        categories,
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: {
          style: {
            colors: "#9CA3AF",
            fontSize: "12px",
          },
        },
      },
      yaxis: {
        labels: {
          formatter: (val: number) => `${formatNumber(Math.round(val))} kg`,
          style: {
            colors: "#9CA3AF",
            fontSize: "12px",
          },
        },
      },
      tooltip: {
        theme: "light",
        y: {
          formatter: (val: number | null) => formatWeightKg(val),
        },
      },
      legend: {
        show: false,
      },
    }),
    [barColors, categories],
  );

  if (!hasAnyData) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 p-8 text-center dark:border-gray-800">
        <Badge variant="light" color="gray" size="sm">
          Data tidak tersedia
        </Badge>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Belum ada catatan tonase bulanan Bank Sampah yang tersedia untuk
          ditampilkan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-brand-600" />
          <span>Periode terpilih</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-gray-400" />
          <span>Periode pembanding</span>
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <ReactApexChart
          options={options}
          series={series}
          type="bar"
          height={300}
        />
      </div>
    </div>
  );
}
