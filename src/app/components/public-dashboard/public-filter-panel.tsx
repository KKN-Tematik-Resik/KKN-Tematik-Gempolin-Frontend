"use client";

import { cn } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertIcon, ChevronDownIcon, ClockIcon, RegenerateIcon } from "@/icons";
import {
  DEFAULT_PUBLIC_FILTER,
  validatePublicDateRange,
} from "@/lib/filters/public-filter";
import { defaultsForMode } from "@/lib/public-dashboard-service";
import type {
  ActivityFilterType,
  GroupFreshnessMeta,
  ObjectFilterType,
  PeriodGranularity,
  PublicDashboardOptions,
  PublicFilterState,
} from "@/types/public-dashboard";
import { useState } from "react";

interface PublicFilterPanelProps {
  periodLabel: string;
  filter: PublicFilterState;
  onChangeFilter: (newFilter: PublicFilterState) => void;
  options: PublicDashboardOptions;
  freshnessMeta: {
    demografi: GroupFreshnessMeta;
    gempolin: GroupFreshnessMeta;
  };
}

const PERIOD_MODE_LABELS: Record<PeriodGranularity, string> = {
  semua: "Seluruh Periode",
  bulanan: "Bulanan",
  mingguan: "Mingguan",
  harian: "Harian",
  kustom: "Rentang Tanggal",
};

export default function PublicFilterPanel({
  filter,
  periodLabel,
  onChangeFilter,
  options,
  freshnessMeta,
}: PublicFilterPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState<string>(filter.startDate);
  const [draftEndDate, setDraftEndDate] = useState<string>(filter.endDate);
  const [dateError, setDateError] = useState<string | null>(null);

  const availableRts =
    filter.rw === "all" ? [] : (options.rtsByRw[filter.rw] ?? []);

  const handlePeriodModeChange = (periodMode: PeriodGranularity) => {
    setDateError(null);
    const next = defaultsForMode(filter, periodMode, options);
    if (periodMode === "kustom") {
      setDraftStartDate(next.startDate);
      setDraftEndDate(next.endDate);
    }
    onChangeFilter(next);
  };

  const handleCustomDateChange = (nextStart: string, nextEnd: string) => {
    setDraftStartDate(nextStart);
    setDraftEndDate(nextEnd);
    const check = validatePublicDateRange(nextStart, nextEnd);
    if (!check.valid) {
      setDateError(check.error);
      return;
    }
    setDateError(null);
    onChangeFilter({
      ...filter,
      periodMode: "kustom",
      startDate: nextStart,
      endDate: nextEnd,
    });
  };

  const handleReset = () => {
    setDateError(null);
    setDraftStartDate(DEFAULT_PUBLIC_FILTER.startDate);
    setDraftEndDate(DEFAULT_PUBLIC_FILTER.endDate);
    onChangeFilter(DEFAULT_PUBLIC_FILTER);
  };

  const selectClass =
    "h-10 w-full appearance-none bg-none rounded-lg border border-gray-200 bg-white ps-3 pe-9 text-sm font-medium text-gray-900 outline-none transition hover:border-gray-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:disabled:bg-gray-850 dark:disabled:text-gray-500";

  const dateInputClass =
    "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900 outline-none transition hover:border-gray-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

  const freshnessItems = [
    { key: "Partisipasi", meta: freshnessMeta.demografi },
    { key: "Gempolin", meta: freshnessMeta.gempolin },
  ];

  return (
    <section
      aria-label="Header dan Filter Dashboard Publik"
      className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900"
    >
      {/* Lapis 1: Judul Halaman + Informasi Pembaruan Data Terpusat (FR-10) */}
      <div className="flex flex-col gap-2 border-gray-100 lg:flex-row lg:border-b lg:pb-4 lg:items-center lg:justify-between dark:border-gray-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="shrink-0 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl lg:whitespace-nowrap dark:text-white">
            Dashboard Publik
          </h1>
          <Button
            type="button"
            className="lg:hidden"
            variant="outline"
            aria-expanded={expanded}
            aria-controls="public-filters"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Tutup" : "Filter"}
            <ChevronDownIcon className={cn("size-4", expanded && "rotate-180")} />
          </Button>
        </div>
        <p className="text-xs text-gray-700 tabular-nums lg:hidden dark:text-gray-200">
          <span className="block">Gempolin · {periodLabel}</span>
          {filter.rw === "all" ? "Semua RW" : `RW ${filter.rw}`}
          {filter.rt !== "all" ? ` · RT ${filter.rt}` : ""}
          {" · "}<span className="capitalize">{filter.objek === "kk" ? "KK" : filter.objek} {filter.aktivitas}</span>
        </p>
        {!expanded && (
          <div className="space-y-1 text-xs text-gray-500 tabular-nums lg:hidden dark:text-gray-400">
            <p>
              {freshnessMeta.demografi.lastUpdatedWib !== freshnessMeta.gempolin.lastUpdatedWib
                ? "Gempolin · " : null}
              {freshnessMeta.gempolin.lastUpdatedWib}
            </p>
            {freshnessItems.filter(({ meta }) => meta.isStale).map(({ key }) => (
              <Badge key={key} variant="light" color="warning" size="sm">
                {key} perlu diperbarui
              </Badge>
            ))}
          </div>
        )}

        <div className={cn("flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 lg:flex dark:text-gray-400", expanded ? "flex" : "hidden")}>
          {freshnessItems.map((item) => (
            <div key={item.key} className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5 shrink-0 text-gray-400 dark:text-gray-500" />
              <span>
                <strong className="font-semibold text-gray-700 dark:text-gray-300">
                  {item.key}:
                </strong>{" "}
                <span>{item.meta.periodLabel}</span>{" "}
                <span>({item.meta.lastUpdatedWib})</span>
              </span>
              {item.meta.isStale && (
                <Badge variant="light" color="warning" size="sm">
                  Perlu diperbarui
                </Badge>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Lapis 2: Baris Filter 1 Baris (FR-06, FR-07) */}
      <div id="public-filters" className={cn("mt-4 grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid lg:grid-cols-12 lg:items-end", expanded ? "grid" : "hidden")}>
        {/* 1. Periode */}
        <div className="space-y-1.5 lg:col-span-4">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Periode
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <label htmlFor="filter-period-mode" className="sr-only">
                Jenis Periode
              </label>
              <select
                id="filter-period-mode"
                value={filter.periodMode}
                onChange={(e) =>
                  handlePeriodModeChange(e.target.value as PeriodGranularity)
                }
                className={selectClass}
              >
                {(["semua", "bulanan", "mingguan", "harian", "kustom"] as const).map(
                  (mode) => (
                    <option key={mode} value={mode}>
                      {PERIOD_MODE_LABELS[mode]}
                    </option>
                  ),
                )}
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                <ChevronDownIcon className="size-4" />
              </span>
            </div>

            {filter.periodMode === "semua" && (
              <div className="flex items-center px-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                Semua data tersedia
              </div>
            )}

            {filter.periodMode === "bulanan" && (
              <div className="relative">
                <label htmlFor="filter-month" className="sr-only">
                  Pilih Bulan
                </label>
                <select
                  id="filter-month"
                  value={filter.selectedMonth}
                  onChange={(e) =>
                    onChangeFilter({ ...filter, selectedMonth: e.target.value })
                  }
                  className={selectClass}
                >
                  {options.availableMonths.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                  <ChevronDownIcon className="size-4" />
                </span>
              </div>
            )}

            {filter.periodMode === "mingguan" && (
              <div className="relative">
                <label htmlFor="filter-week" className="sr-only">
                  Pilih Minggu
                </label>
                <select
                  id="filter-week"
                  value={filter.selectedWeek}
                  onChange={(e) =>
                    onChangeFilter({ ...filter, selectedWeek: e.target.value })
                  }
                  className={selectClass}
                >
                  {options.availableWeeks.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                  <ChevronDownIcon className="size-4" />
                </span>
              </div>
            )}

            {filter.periodMode === "harian" && (
              <div>
                <label htmlFor="filter-date" className="sr-only">
                  Pilih Tanggal
                </label>
                <input
                  id="filter-date"
                  type="date"
                  value={filter.selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      onChangeFilter({
                        ...filter,
                        selectedDate: e.target.value,
                      });
                    }
                  }}
                  className={dateInputClass}
                />
              </div>
            )}

            {filter.periodMode === "kustom" && (
              <div className="flex items-center px-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                Pilih tanggal di bawah
              </div>
            )}
          </div>
        </div>

        {/* 2. Wilayah (RW & RT) */}
        <div className="space-y-1.5 lg:col-span-3">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Wilayah
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <label htmlFor="filter-rw" className="sr-only">
                Pilih RW
              </label>
              <select
                id="filter-rw"
                value={filter.rw}
                onChange={(e) =>
                  onChangeFilter({ ...filter, rw: e.target.value, rt: "all" })
                }
                className={selectClass}
              >
                <option value="all">Semua RW</option>
                {options.availableRws.map((rw) => (
                  <option key={rw} value={rw}>
                    RW {rw}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                <ChevronDownIcon className="size-4" />
              </span>
            </div>

            <div className="relative">
              <label htmlFor="filter-rt" className="sr-only">
                Pilih RT
              </label>
              <select
                id="filter-rt"
                value={filter.rt}
                disabled={filter.rw === "all"}
                onChange={(e) =>
                  onChangeFilter({ ...filter, rt: e.target.value })
                }
                className={selectClass}
              >
                <option value="all">Semua RT</option>
                {availableRts.map((rt) => (
                  <option key={rt} value={rt}>
                    RT {rt}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                <ChevronDownIcon className="size-4" />
              </span>
            </div>
          </div>
        </div>

        {/* 3. Fokus Partisipasi (Objek & Aktivitas) */}
        <div className="space-y-1.5 lg:col-span-3">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Fokus Partisipasi
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <label htmlFor="filter-objek" className="sr-only">
                Hitung per Objek
              </label>
              <select
                id="filter-objek"
                value={filter.objek}
                onChange={(e) =>
                  onChangeFilter({
                    ...filter,
                    objek: e.target.value as ObjectFilterType,
                  })
                }
                className={selectClass}
              >
                <option value="rumah">Rumah</option>
                <option value="kk">KK</option>
                <option value="warga">Warga</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                <ChevronDownIcon className="size-4" />
              </span>
            </div>

            <div className="relative">
              <label htmlFor="filter-aktivitas" className="sr-only">
                Jenis Kegiatan
              </label>
              <select
                id="filter-aktivitas"
                value={filter.aktivitas}
                onChange={(e) =>
                  onChangeFilter({
                    ...filter,
                    aktivitas: e.target.value as ActivityFilterType,
                  })
                }
                className={selectClass}
              >
                <option value="memilah">Memilah</option>
                <option value="mengolah">Mengolah</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400">
                <ChevronDownIcon className="size-4" />
              </span>
            </div>
          </div>
        </div>

        {/* 4. Tombol Atur Ulang */}
        <div className="lg:col-span-2 lg:flex lg:justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <RegenerateIcon className="size-4 text-gray-500 dark:text-gray-400" />
            <span>Atur Ulang</span>
          </button>
        </div>
      </div>

      {/* Rentang Tanggal Kustom */}
      {filter.periodMode === "kustom" && (
        <div className={cn("mt-3.5 flex-wrap items-center gap-2.5 border-t border-gray-100 pt-3.5 lg:flex dark:border-gray-800", expanded ? "flex" : "hidden")}>
          <label
            htmlFor="filter-start-date"
            className="text-xs font-medium text-gray-600 dark:text-gray-300"
          >
            Dari
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={draftStartDate}
            onChange={(e) =>
              handleCustomDateChange(e.target.value, draftEndDate)
            }
            className={`${dateInputClass} w-auto`}
          />
          <label
            htmlFor="filter-end-date"
            className="text-xs font-medium text-gray-600 dark:text-gray-300"
          >
            Sampai
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={draftEndDate}
            onChange={(e) =>
              handleCustomDateChange(draftStartDate, e.target.value)
            }
            className={`${dateInputClass} w-auto`}
          />
        </div>
      )}

      {/* Pesan Kesalahan Rentang Tanggal (FR-08) */}
      {dateError && (
        <div
          role="alert"
          className="mt-3.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
        >
          <AlertIcon className="size-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      <p className={cn("mt-3 text-xs text-gray-500 lg:block dark:text-gray-400", !expanded && "hidden")}>
        Filter periode hanya berlaku pada data Gempolin. Data demografi dan
        partisipasi bersifat snapshot tetap.
      </p>
    </section>
  );
}
