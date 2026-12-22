"use client";

import type { GempolinHarianTotal } from "@/types/gempolin";
import { formatNumber } from "@/utils";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import React, { useMemo } from "react";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="h-72 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
  ),
});

export interface GempolinTrendChartProps {
  data: GempolinHarianTotal[];
}

const dayLabel = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const DAY_MS = 86_400_000;
const kg = (v: number) => `${formatNumber(Math.round(v))} kg`; // dibulatkan hanya saat tampil

export default function GempolinTrendChart({ data }: GempolinTrendChartProps) {
  const { days, values, averageVal, maxVal, maxDate } = useMemo(() => {
    const dailyMap = new Map<number, number>();
    for (const item of data) {
      const x = Date.parse(`${item.tanggal}T00:00:00Z`);
      if (!Number.isNaN(x)) dailyMap.set(x, (dailyMap.get(x) ?? 0) + item.beratTerolah);
    }
    const recorded = [...dailyMap.keys()].sort((a, b) => a - b);
    if (recorded.length === 0) return { days: [] as number[], values: [], averageVal: null, maxVal: null, maxDate: "—" };
    // Satu kategori per hari kalender (label unik, tanpa tick pecahan hari); hari tanpa catatan = null, bukan 0 kg.
    const allDays: number[] = [];
    for (let x = recorded[0]; x <= recorded[recorded.length - 1]; x += DAY_MS) allDays.push(x);
    const peak = recorded.reduce((a, b) => ((dailyMap.get(b) ?? 0) > (dailyMap.get(a) ?? 0) ? b : a));
    return {
      days: allDays,
      values: allDays.map((x) => dailyMap.get(x) ?? null),
      averageVal: recorded.reduce((acc, x) => acc + (dailyMap.get(x) ?? 0), 0) / recorded.length, // per hari tercatat
      maxVal: dailyMap.get(peak) ?? null,
      maxDate: dayLabel.format(peak),
    };
  }, [data]);

  const series = useMemo(() => [{ name: "Berat Terolah", data: values }], [values]);

  const options: ApexOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        height: 310,
        toolbar: { show: false },
        zoom: { enabled: false },
        fontFamily: "inherit",
      },
      colors: ["#059669"], // Pine Green (Brand 600)
      plotOptions: {
        bar: {
          borderRadius: 4,
          borderRadiusApplication: "end",
          columnWidth: "60%",
        },
      },
      dataLabels: {
        enabled: false,
      },
      annotations: {
        yaxis: [
          {
            y: averageVal ?? 0,
            borderColor: "#F59E0B", // Amber 500
            strokeDashArray: 5,
            borderWidth: 2,
            label: {
              borderColor: "#F59E0B",
              style: {
                color: "#111827",
                background: "#F59E0B",
                fontSize: "11px",
                fontWeight: 600,
              },
              text: `Rata-rata per hari tercatat: ${kg(averageVal ?? 0)}`,
              position: "right",
              offsetX: -10,
            },
          },
        ],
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
        type: "category",
        categories: days,
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: {
          style: {
            colors: "#9CA3AF",
            fontSize: "11px",
          },
          rotate: -45,
          rotateAlways: false,
          formatter: (value: string) => (value === undefined ? "" : dayLabel.format(Number(value))),
        },
      },
      yaxis: {
        labels: {
          formatter: (val: number) => `${Math.round(val)} kg`,
          style: {
            colors: "#9CA3AF",
            fontSize: "11px",
          },
        },
      },
      tooltip: {
        theme: "light",
        x: { formatter: (_val: number, opts?: { dataPointIndex: number }) => dayLabel.format(days[opts?.dataPointIndex ?? 0] ?? 0) },
        y: {
          formatter: (val: number) => {
            const diff = Math.round(val - (averageVal ?? 0));
            const diffText =
              diff > 0
                ? `(+${formatNumber(diff)} kg di atas rata-rata)`
                : diff < 0
                  ? `(${formatNumber(Math.abs(diff))} kg di bawah rata-rata)`
                  : "(Sama dengan rata-rata)";
            return `${formatNumber(val)} kg ${diffText}`;
          },
        },
      },
      legend: {
        show: false,
      },
      // Layar < sm: 30 label harian tidak muat; tampilkan ±6 label (tickAmount tidak berlaku untuk batang kategori).
      responsive: [
        {
          breakpoint: 640,
          options: {
            xaxis: {
              labels: {
                formatter: (value: string) => {
                  const i = days.indexOf(Number(value));
                  return i % Math.ceil(days.length / 6) === 0 ? dayLabel.format(Number(value)) : "";
                },
              },
            },
          },
        },
      ],
    }),
    [averageVal, days],
  );

  if (averageVal === null) {
    return (
      <p className="flex h-72 items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">
        Belum ada catatan dalam periode ini
      </p>
    );
  }

  return (
    <div className="w-full space-y-3">
      {/* Legend & Stats Ringkasan Cepat */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-xs bg-brand-600" />
            <span className="font-medium text-gray-600 dark:text-gray-300">
              Berat Terolah per Hari
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
            <span className="font-medium text-amber-700 dark:text-amber-400">
              Rata-rata per hari tercatat ({kg(averageVal)})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
          <span>
            Puncak:{" "}
            <strong className="text-gray-900 tabular-nums dark:text-white">
              {formatNumber(maxVal)} kg
            </strong>{" "}
            ({maxDate})
          </span>
        </div>
      </div>

      {/* Kontainer Grafik Batang */}
      <div className="overflow-hidden">
        <ReactApexChart
          options={options}
          series={series}
          type="bar"
          height={310}
        />
      </div>
    </div>
  );
}
