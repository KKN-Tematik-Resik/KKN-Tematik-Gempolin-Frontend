"use client";

import { cn } from "@/utils";
import { useTheme } from "@/context/theme-context";
import type { RtWasteBreakdownItem } from "@/types/public-dashboard";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { useMemo, useState, useSyncExternalStore } from "react";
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
  activeRt?: string;
  available: boolean;
  rtItems: RtWasteBreakdownItem[];
}

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia("(min-width: 40rem)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export default function RtWasteBarChart({
  activeRt,
  available,
  rtItems,
}: RtWasteBarChartProps) {
  const { theme } = useTheme();
  const desktop = useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia("(min-width: 40rem)").matches,
    () => false,
  );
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
      !isSingleRw && activeRwFilter === "all" && (!desktop || displayScope === "top10") && list.length > 10;

    return {
      fullFilteredList: list,
      visibleList: shouldSlice ? list.slice(0, 10) : list,
    };
  }, [rtItems, isSingleRw, activeRwFilter, sortBy, displayScope, desktop]);

  const { categories, seriesData, totalKg } = useMemo(() => {
    const cats = visibleList.map((item) =>
      isSingleRw || activeRwFilter !== "all"
        ? item.rt === activeRt ? `${item.rt} ✓` : item.rt
        : `${item.rt} (${item.rw})`,
    );
    const vals = visibleList.map((item) => item.verifiedKg);
    const total = fullFilteredList.reduce((acc, item) => acc + item.verifiedKg, 0);

    return {
      categories: cats,
      seriesData: vals,
      totalKg: total,
    };
  }, [visibleList, fullFilteredList, isSingleRw, activeRwFilter, activeRt]);

  const maxKg = Math.max(...seriesData) || 1;
  const comparisonRw = isSingleRw ? uniqueRws[0] : activeRwFilter;
  const options: ApexOptions = {
    chart: {
      type: "bar",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
      zoom: { enabled: false },
    },
    colors: visibleList.map((item) => item.rt === activeRt
      ? (isDark ? "#7DD3FC" : "#0369A1")
      : (isDark ? "#34D399" : "#059669")),
    legend: { show: false },
    plotOptions: {
      bar: {
        distributed: true,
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
          const pct = ((val / (totalKg || 1)) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 });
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
            <div className="hidden rounded-lg bg-gray-100 sm:inline-flex p-0.5 dark:bg-gray-800">
              <button
                type="button"
                aria-pressed={displayScope === "top10"}
                onClick={() => setDisplayScope("top10")}
                className={`min-h-10 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  displayScope === "top10"
                    ? "bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                Top 10
              </button>
              <button
                type="button"
                aria-pressed={displayScope === "all"}
                onClick={() => setDisplayScope("all")}
                className={`min-h-10 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  displayScope === "all"
                    ? "bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                {`Semua (${fullFilteredList.length})`}
              </button>
            </div>
          )}

          {!isSingleRw && (
            <select
              aria-label="Filter RW pada grafik per RT"
              value={activeRwFilter}
              onChange={(e) => setSelectedRwFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-300 bg-white ps-3 pe-9 text-xs font-medium text-gray-700 focus:border-brand-500 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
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
            className="h-10 rounded-lg border border-gray-300 bg-white ps-3 pe-9 text-xs font-medium text-gray-700 focus:border-brand-500 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value="highest">Tertinggi</option>
            <option value="lowest">Terendah</option>
            <option value="name">Urut RT</option>
          </select>
        </div>
      </div>

      {comparisonRw && comparisonRw !== "all" ? (
        <p className="mt-3 text-sm font-medium text-gray-700 tabular-nums dark:text-gray-200">
          Perbandingan seluruh RT di {comparisonRw}
          {activeRt ? (
            <span className="ms-2 font-semibold text-sky-700 dark:text-sky-300">
              {activeRt} terpilih
            </span>
          ) : null}
        </p>
      ) : null}
      {!available || seriesData.length === 0 ? (
        <div className="mt-4 flex h-56 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          Data belum tersedia
        </div>
      ) : !desktop ? (
        <div className="mt-4 text-xs tabular-nums">
          <ol className="space-y-3">
            {visibleList.map((item, index) => (
              <li key={item.id}>
                <div className="flex flex-wrap justify-between gap-x-2 font-medium text-gray-700 dark:text-gray-200">
                  <span>{categories[index]}</span>
                  <strong>{item.verifiedKg.toLocaleString("id-ID")} kg</strong>
                </div>
                <div className="mt-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800" aria-hidden="true">
                  <div
                    className={cn("h-full rounded-full", activeRt === item.rt
                      ? "bg-sky-700 dark:bg-sky-300" : "bg-brand-700 dark:bg-brand-400")}
                    style={{ width: `${100 * item.verifiedKg / maxKg}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
          {fullFilteredList.length > visibleList.length ? (
            <a
              href="#rekap-rt"
              className="mt-3 inline-flex min-h-10 items-center font-semibold text-brand-700 underline dark:text-brand-400"
            >
              Semua ({fullFilteredList.length}) · Lihat tabel per RT
            </a>
          ) : null}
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
