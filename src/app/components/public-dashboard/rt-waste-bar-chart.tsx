"use client";

import { useTheme } from "@/context/theme-context";
import type { RtWasteBreakdownItem } from "@/types/public-dashboard";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import IndicatorHelp from "./indicator-help";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full animate-pulse items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
      <span className="text-xs text-gray-400">Memuat grafik per RT...</span>
    </div>
  ),
});

type SortOption = "highest" | "lowest" | "name";
type DisplayScope = "top10" | "all";

interface RtWasteBarChartProps {
  available: boolean;
  rtItems: RtWasteBreakdownItem[];
}

export default function RtWasteBarChart({
  available,
  rtItems,
}: RtWasteBarChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const uniqueRws = useMemo(() => {
    const set = new Set(rtItems.map((item) => item.rw));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rtItems]);

  const isSingleRw = uniqueRws.length <= 1;
  const [selectedRwFilter, setSelectedRwFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("highest");
  const [displayScope, setDisplayScope] = useState<DisplayScope>("top10");

  const activeRwFilter =
    !isSingleRw && uniqueRws.includes(selectedRwFilter)
      ? selectedRwFilter
      : "all";

  const { fullFilteredList, visibleList } = useMemo(() => {
    let list = [...rtItems];
    if (!isSingleRw && activeRwFilter !== "all") {
      list = list.filter((item) => item.rw === activeRwFilter);
    }

    if (sortBy === "highest") {
      list.sort((a, b) => b.verifiedKg - a.verifiedKg);
    } else if (sortBy === "lowest") {
      list.sort((a, b) => a.verifiedKg - b.verifiedKg);
    } else {
      list.sort((a, b) => {
        if (a.rw !== b.rw) return a.rw.localeCompare(b.rw);
        return a.rt.localeCompare(b.rt);
      });
    }

    const shouldSlice =
      activeRwFilter === "all" && displayScope === "top10" && list.length > 10;

    return {
      fullFilteredList: list,
      visibleList: shouldSlice ? list.slice(0, 10) : list,
    };
  }, [rtItems, isSingleRw, activeRwFilter, sortBy, displayScope]);

  const { categories, seriesData, totalKg } = useMemo(() => {
    const cats = visibleList.map((item) =>
      isSingleRw || activeRwFilter !== "all"
        ? item.rt
        : `${item.rt} (${item.rw})`,
    );
    const vals = visibleList.map((item) => item.verifiedKg);
    const total = fullFilteredList.reduce((acc, item) => acc + item.verifiedKg, 0);

    return {
      categories: cats,
      seriesData: vals,
      totalKg: total,
    };
  }, [visibleList, fullFilteredList, isSingleRw, activeRwFilter]);

  const options: ApexOptions = {
    chart: {
      type: "bar",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
      zoom: { enabled: false },
    },
    colors: [isDark ? "#34D399" : "#059669"],
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: categories.length <= 10 ? "44%" : "58%",
        borderRadius: 5,
        borderRadiusApplication: "end",
        dataLabels: { position: "top" },
      },
    },
    dataLabels: {
      enabled: categories.length <= 10,
      formatter: (val: number) => `${val.toLocaleString("id-ID")}`,
      offsetY: -20,
      style: {
        fontSize: "11px",
        fontWeight: 600,
        colors: [isDark ? "#F8FAFC" : "#0F172A"],
      },
    },
    grid: {
      borderColor: isDark ? "#1E293B" : "#F1F5F9",
      yaxis: { lines: { show: true } },
      xaxis: { lines: { show: false } },
      padding: { top: 24 },
    },
    xaxis: {
      categories,
      labels: {
        rotate: categories.length > 8 ? -35 : 0,
        rotateAlways: categories.length > 10,
        trim: false,
        style: {
          colors: isDark ? "#CBD5E1" : "#475569",
          fontSize: "11px",
          fontWeight: 500,
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (val: number) => `${val.toLocaleString("id-ID")} kg`,
        style: {
          colors: isDark ? "#CBD5E1" : "#475569",
          fontSize: "11px",
        },
      },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val: number, opts?: { dataPointIndex?: number }) => {
          const item =
            opts?.dataPointIndex !== undefined
              ? visibleList[opts.dataPointIndex]
              : undefined;
          const pct = ((val / (totalKg || 1)) * 100).toFixed(1);
          const reqPart = item
            ? ` · ${item.requestCount.toLocaleString("id-ID")} request`
            : "";
          return `${val.toLocaleString("id-ID")} kg (${pct}%)${reqPart}`;
        },
      },
    },
  };

  const series = [{ name: "Total Sampah (kg)", data: seriesData }];
  const chartMinWidth = Math.max(640, categories.length * 46);

  return (
    <section
      aria-label="Total Sampah per RT"
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 lg:flex-row lg:items-center lg:justify-between dark:border-gray-800">
        <div className="flex items-center gap-1.5">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Total Sampah per RT
          </h3>
          <IndicatorHelp
            title="Total Sampah per RT"
            description="Agregat berat sampah terverifikasi (kg) per RT tanpa data pribadi warga."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSingleRw && activeRwFilter === "all" && fullFilteredList.length > 10 && (
            <div className="inline-flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
              <button
                type="button"
                onClick={() => setDisplayScope("top10")}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  displayScope === "top10"
                    ? "bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                Top 10
              </button>
              <button
                type="button"
                onClick={() => setDisplayScope("all")}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  displayScope === "all"
                    ? "bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                Semua ({fullFilteredList.length})
              </button>
            </div>
          )}

          {!isSingleRw && (
            <select
              aria-label="Filter RW pada grafik per RT"
              value={activeRwFilter}
              onChange={(e) => setSelectedRwFilter(e.target.value)}
              className="h-8.5 rounded-lg border border-gray-300 bg-white ps-2.5 pe-8 text-xs font-medium text-gray-700 focus:border-brand-500 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="all">Semua RW</option>
              {uniqueRws.map((rw) => (
                <option key={rw} value={rw}>
                  {rw}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Urutkan grafik per RT"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-8.5 rounded-lg border border-gray-300 bg-white ps-2.5 pe-8 text-xs font-medium text-gray-700 focus:border-brand-500 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value="highest">Tertinggi</option>
            <option value="lowest">Terendah</option>
            <option value="name">Urut RT</option>
          </select>
        </div>
      </div>

      {!available || seriesData.length === 0 ? (
        <div className="mt-4 flex h-56 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          Data belum tersedia
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <div
            style={{
              minWidth: categories.length > 10 ? `${chartMinWidth}px` : "100%",
            }}
          >
            <ReactApexChart
              options={options}
              series={series}
              type="bar"
              height={290}
            />
          </div>
        </div>
      )}
    </section>
  );
}
