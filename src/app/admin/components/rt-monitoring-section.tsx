"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircleIcon,
  ChevronUpDownIcon,
  MinusIcon,
  RegenerateIcon,
  SearchIcon,
} from "@/icons";
import type { AdminDashboardFailures, RtMonitoringRow } from "@/types/admin-dashboard";
import { formatPercentage } from "@/utils/calculations";
import { formatPeriodeLabel } from "@/utils/formatters";
import {
  compareRows,
  getRowSearchText,
  type SortKey,
  type SortState,
} from "./rt-monitoring-table-utils";
import LoadErrorNotice from "./load-error-notice";

interface RtMonitoringSectionProps {
  initialData: RtMonitoringRow[];
  failed: Pick<AdminDashboardFailures, "demography" | "gempolin">;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const SORTABLE_COLUMNS: { key: SortKey; label: string; align: "start" | "end" }[] = [
  { key: "rw", label: "RW", align: "start" },
  { key: "rt", label: "RT", align: "start" },
  { key: "totalRumah", label: "Rumah", align: "end" },
  { key: "totalKk", label: "KK", align: "end" },
  { key: "partisipasiMemilahPct", label: "Memilah", align: "end" },
  { key: "partisipasiMengolahPct", label: "Mengolah", align: "end" },
  { key: "gempolinProcessedKg", label: "Gempolin (Terolah)", align: "end" },
];

function getPageNumbers(
  current: number,
  total: number,
): (number | "ellipsis-start" | "ellipsis-end")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis-start" | "ellipsis-end")[] = [1];
  if (current > 3) pages.push("ellipsis-start");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis-end");
  pages.push(total);
  return pages;
}

export default function RtMonitoringSection({
  initialData,
  failed,
}: RtMonitoringSectionProps) {
  const [selectedPeriode, setSelectedPeriode] = useState<string>("all");
  const [selectedRw, setSelectedRw] = useState<string>("all");
  const [selectedRt, setSelectedRt] = useState<string>("all");
  const [selectedSource, setSelectedSource] = useState<string>("all");
  const [selectedQuality, setSelectedQuality] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [sort, setSort] = useState<SortState | null>(null);
  const [pageSize, setPageSize] = useState<number | "all">(10);
  const [activeNote, setActiveNote] = useState<{
    wilayah: string;
    text: string;
  } | null>(null);

  // Snapshot demografi tidak berperiode → hanya "Semua Periode" bila tak ada periode di data.
  const periodeOptions = useMemo(
    () => Array.from(new Set(initialData.map((d) => d.periode).filter(Boolean))).sort().reverse(),
    [initialData],
  );

  const rwOptions = useMemo(() => {
    return Array.from(new Set(initialData.map((d) => d.rw))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [initialData]);

  const rtOptions = useMemo(() => {
    const scoped =
      selectedRw === "all"
        ? initialData
        : initialData.filter((d) => d.rw === selectedRw);
    return Array.from(new Set(scoped.map((d) => d.rt))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [initialData, selectedRw]);

  const handleRwChange = (newRw: string) => {
    setSelectedRw(newRw);
    setSelectedRt("all");
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return initialData.filter((row) => {
      if (selectedPeriode !== "all" && row.periode !== selectedPeriode) {
        return false;
      }
      if (selectedRw !== "all" && row.rw !== selectedRw) return false;
      if (selectedRt !== "all" && row.rt !== selectedRt) return false;

      if (
        selectedSource === "gempolin" &&
        row.gempolinRequests === null &&
        row.gempolinProcessedKg === null
      ) {
        return false;
      }
      if (selectedSource === "demografi" && row.totalRumah === null) {
        return false;
      }

      if (
        selectedQuality !== "all" &&
        row.statusKualitas !== selectedQuality
      ) {
        return false;
      }

      if (query !== "" && !getRowSearchText(row).includes(query)) {
        return false;
      }

      return true;
    });
  }, [
    initialData,
    selectedPeriode,
    selectedRw,
    selectedRt,
    selectedSource,
    selectedQuality,
    searchQuery,
  ]);

  const sortedData = useMemo(
    () =>
      sort ? [...filteredData].sort((a, b) => compareRows(a, b, sort)) : filteredData,
    [filteredData, sort],
  );

  const itemsPerPage =
    pageSize === "all" ? Math.max(1, sortedData.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sortedData.length / itemsPerPage));
  const activePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const startIndex = (activePage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, activePage, itemsPerPage]);

  const handleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key && prev.dir === "asc"
        ? { key, dir: "desc" }
        : { key, dir: "asc" },
    );
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedPeriode !== "all" ||
    selectedRw !== "all" ||
    selectedRt !== "all" ||
    selectedSource !== "all" ||
    selectedQuality !== "all" ||
    searchQuery.trim() !== "";

  const handleResetFilters = () => {
    setSelectedPeriode("all");
    setSelectedRw("all");
    setSelectedRt("all");
    setSelectedSource("all");
    setSelectedQuality("all");
    setSearchQuery("");
    setCurrentPage(1);
  };

  const renderQualityBadge = (status: RtMonitoringRow["statusKualitas"]) => {
    switch (status) {
      case "lengkap":
        return (
          <Badge variant="light" color="success" size="sm">
            <CheckCircleIcon className="size-3" />
            Lengkap
          </Badge>
        );
      case "ditandai":
        return (
          <Badge variant="light" color="warning" size="sm">
            <AlertIcon className="size-3" />
            Belum Lengkap
          </Badge>
        );
      case "kosong":
        return (
          <Badge variant="light" color="gray" size="sm">
            <MinusIcon className="size-3" />
            Kosong
          </Badge>
        );
    }
  };

  const startItem =
    sortedData.length > 0 ? (activePage - 1) * itemsPerPage + 1 : 0;
  const endItem = Math.min(activePage * itemsPerPage, sortedData.length);
  const pageNumbers = getPageNumbers(activePage, totalPages);

  // Tanpa demografi, baris RT hanya berisi Gempolin dan akan terbaca "Kosong": tampilkan galat saja.
  if (failed.demography) {
    return (
      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="border-b border-gray-100 pb-4 text-base font-semibold text-gray-900 dark:border-gray-800 dark:text-white">
          Pemantauan Data Wilayah (RW & RT)
        </h2>
        <LoadErrorNotice message="Data demografi per RT gagal dimuat. Status kualitas dan partisipasi RT belum dapat ditampilkan." />
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      {/* Header Tabel */}
      <div className="flex flex-col gap-1 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Pemantauan Data Wilayah (RW & RT)
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Daftar rincian data demografi partisipasi warga dan operasional
          pengolahan Gempolin di tingkat RW/RT.
        </p>
      </div>

      {failed.gempolin ? (
        <LoadErrorNotice message="Data Gempolin per RT gagal dimuat; kolom Gempolin belum dapat ditampilkan." />
      ) : null}

      {/* Filter Bar 2 Baris Rapi: Pencarian + Reset, lalu 5 Dimensi Filter Sejajar */}
      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800/80 dark:bg-white/[0.02]">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="rt-monitoring-search" className="sr-only">
              Cari data wilayah RW/RT
            </label>
            <input
              id="rt-monitoring-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari semua data tabel..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-8 pe-3 text-xs text-gray-800 placeholder-gray-400 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={!hasActiveFilters}
            onClick={handleResetFilters}
            className="gap-1.5 text-xs"
          >
            <RegenerateIcon className="size-3.5" />
            <span>Reset Filter</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="filter-periode"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              Periode
            </label>
            <select
              id="filter-periode"
              value={selectedPeriode}
              onChange={(e) => {
                setSelectedPeriode(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="all">Semua Periode</option>
              {periodeOptions.map((p) => (
                <option key={p} value={p}>
                  {formatPeriodeLabel(p)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-rw"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              Wilayah RW
            </label>
            <select
              id="filter-rw"
              value={selectedRw}
              onChange={(e) => handleRwChange(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="all">Semua RW</option>
              {rwOptions.map((rw) => (
                <option key={rw} value={rw}>
                  {rw}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-rt"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              Wilayah RT
            </label>
            <select
              id="filter-rt"
              value={selectedRt}
              onChange={(e) => {
                setSelectedRt(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="all">Semua RT</option>
              {rtOptions.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-source"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              Sumber Data
            </label>
            <select
              id="filter-source"
              value={selectedSource}
              onChange={(e) => {
                setSelectedSource(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="all">Semua Sumber Data</option>
              <option value="demografi">Demografi & Partisipasi</option>
              <option value="gempolin">Layanan Gempolin</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-quality"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              Status Kualitas
            </label>
            <select
              id="filter-quality"
              value={selectedQuality}
              onChange={(e) => {
                setSelectedQuality(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="all">Semua Status</option>
              <option value="lengkap">Lengkap (Valid)</option>
              <option value="ditandai">Belum Lengkap (Data RT tidak lengkap)</option>
              <option value="kosong">Kosong (Belum Ada Data Demografi)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Data 9 Kolom Rapi */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <Table className="text-start text-xs">
          <TableHeader className="border-b border-gray-200 bg-gray-50/90 font-semibold text-gray-600 dark:border-gray-800 dark:bg-white/5 dark:text-gray-300">
            <TableRow>
              <TableCell isHeader className="w-12 py-3 ps-4 pe-2 text-center">
                No
              </TableCell>
              {SORTABLE_COLUMNS.map((col) => {
                const dir = sort?.key === col.key ? sort.dir : null;
                const SortIcon =
                  dir === "asc"
                    ? ArrowUpIcon
                    : dir === "desc"
                      ? ArrowDownIcon
                      : ChevronUpDownIcon;
                return (
                  <TableCell
                    key={col.key}
                    isHeader
                    aria-sort={
                      dir === "asc"
                        ? "ascending"
                        : dir === "desc"
                          ? "descending"
                          : "none"
                    }
                    className={`px-3 py-3 ${col.align === "end" ? "text-end" : "text-start"}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 whitespace-nowrap transition hover:text-gray-900 dark:hover:text-white ${col.align === "end" ? "flex-row-reverse" : ""}`}
                    >
                      <span>{col.label}</span>
                      <SortIcon
                        className={`size-3.5 shrink-0 ${dir ? "text-brand-600 dark:text-brand-400" : "text-gray-400 dark:text-gray-500"}`}
                      />
                    </button>
                  </TableCell>
                );
              })}
              <TableCell isHeader className="px-3 py-3 text-center">
                Status
              </TableCell>
              <TableCell isHeader className="py-3 ps-3 pe-4 text-center">
                Catatan
              </TableCell>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, index) => {
                const rowNumber = (activePage - 1) * itemsPerPage + index + 1;

                return (
                  <TableRow
                    key={row.id}
                    className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <TableCell className="py-3 ps-4 pe-2 text-center text-gray-500 tabular-nums dark:text-gray-400">
                      {rowNumber}
                    </TableCell>

                    <TableCell className="px-3 py-3 whitespace-nowrap font-medium text-gray-700 dark:text-gray-300">
                      {row.rw}
                    </TableCell>

                    <TableCell className="px-3 py-3 whitespace-nowrap font-semibold text-gray-900 dark:text-white">
                      {row.rt}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-end text-gray-700 tabular-nums dark:text-gray-300">
                      {row.totalRumah !== null ? (
                        row.totalRumah.toLocaleString("id-ID")
                      ) : (
                        <Badge variant="light" color="gray" size="sm">
                          Data tidak tersedia
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-end text-gray-700 tabular-nums dark:text-gray-300">
                      {row.totalKk !== null ? (
                        row.totalKk.toLocaleString("id-ID")
                      ) : (
                        <Badge variant="light" color="gray" size="sm">
                          Data tidak tersedia
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-end">
                      {row.partisipasiMemilahPct !== null ? (
                        <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                          {formatPercentage(row.partisipasiMemilahPct)}
                        </span>
                      ) : (
                        <Badge variant="light" color="gray" size="sm">
                          Data tidak tersedia
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-end">
                      {row.partisipasiMengolahPct !== null ? (
                        <span className="font-semibold text-brand-700 tabular-nums dark:text-brand-400">
                          {formatPercentage(row.partisipasiMengolahPct)}
                        </span>
                      ) : (
                        <Badge variant="light" color="gray" size="sm">
                          Data tidak tersedia
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-end whitespace-nowrap text-gray-700 tabular-nums dark:text-gray-300">
                      {row.gempolinProcessedKg !== null ? (
                        <span>
                          {row.gempolinProcessedKg.toLocaleString("id-ID")}{" "}
                          <span className="text-xs text-gray-500 dark:text-gray-400">kg</span>
                          <span className="ms-1 text-xs text-gray-500 dark:text-gray-400">
                            ({row.gempolinRequests ?? 0} req)
                          </span>
                        </span>
                      ) : (
                        <Badge variant="light" color="gray" size="sm">
                          Data tidak tersedia
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-center">
                      {renderQualityBadge(row.statusKualitas)}
                    </TableCell>

                    <TableCell className="py-3 ps-3 pe-4 text-center">
                      {row.catatanAnomali ? (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveNote({
                              wilayah: `${row.rw} · ${row.rt}`,
                              text: row.catatanAnomali ?? "",
                            })
                          }
                          title={row.catatanAnomali}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 transition hover:bg-amber-100 hover:text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                        >
                          Lihat Catatan
                        </button>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-600">
                          —
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="py-12 text-center text-gray-500 dark:text-gray-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <p className="text-sm font-medium">
                      Tidak ada data RT yang sesuai dengan kombinasi filter yang
                      dipilih.
                    </p>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleResetFilters}
                      className="mt-1"
                    >
                      Kembalikan Semua Filter
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Footer Paginasi Terpadu Dual-Mode */}
      <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-start">
          <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
            Menampilkan{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {startItem}–{endItem}
            </span>{" "}
            dari{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {sortedData.length}
            </span>{" "}
            data RT
          </p>

          <label className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            Tampilkan
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                );
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-300 bg-white py-1 ps-2.5 pe-8 text-xs text-gray-800 tabular-nums transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
              <option value="all">Semua</option>
            </select>
            per halaman
          </label>
        </div>

        {totalPages > 1 ? (
          <>
            {/* Mobile Compact Stepper */}
            <div className="flex items-center gap-2 sm:hidden">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={activePage <= 1}
                onClick={() => setCurrentPage(Math.max(1, activePage - 1))}
              >
                Sebelumnya
              </Button>
              <span className="text-xs font-medium text-gray-700 tabular-nums dark:text-gray-300">
                Hal. {activePage} dari {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={activePage >= totalPages}
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, activePage + 1))
                }
              >
                Berikutnya
              </Button>
            </div>

            {/* Desktop Full Pagination */}
            <Pagination className="mx-0 hidden w-auto justify-end sm:flex">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    text="Sebelumnya"
                    onClick={() => setCurrentPage(Math.max(1, activePage - 1))}
                    disabled={activePage <= 1}
                    className="cursor-pointer text-xs"
                  />
                </PaginationItem>

                {pageNumbers.map((page) =>
                  typeof page === "string" ? (
                    <PaginationItem key={page}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        isActive={page === activePage}
                        onClick={() => setCurrentPage(page)}
                        className="cursor-pointer text-xs tabular-nums"
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                <PaginationItem>
                  <PaginationNext
                    text="Berikutnya"
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, activePage + 1))
                    }
                    disabled={activePage >= totalPages}
                    className="cursor-pointer text-xs"
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </>
        ) : null}
      </div>

      {/* Dialog Catatan Verifikasi */}
      <Dialog
        open={activeNote !== null}
        onOpenChange={(open) => {
          if (!open) setActiveNote(null);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader className="text-start">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
              <AlertIcon className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Catatan Verifikasi {activeNote?.wilayah}</span>
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {activeNote?.text}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setActiveNote(null)}
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
