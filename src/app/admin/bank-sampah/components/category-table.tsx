"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  BANK_SAMPAH_GROUP_LABELS,
  calculateBankSampahCategoryTotal,
  calculateCategoryShare,
  clampPaginationPage,
} from "@/data/mock/bank-sampah-data";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "@/icons";
import type {
  BankSampahCategoryGroup,
  BankSampahCategoryItem,
} from "@/types/bank-sampah";
import {
  calculateDelta,
  formatNumber,
  formatPercentage,
  formatPercentageDelta,
  formatWeightKg,
} from "@/utils";
import { useMemo, useState } from "react";

export interface CategoryTableProps {
  items: BankSampahCategoryItem[];
  periodeLabel: string;
}

type GroupFilterValue = "semua" | BankSampahCategoryGroup;

const PAGE_SIZE = 10;

const GROUP_FILTER_OPTIONS: Array<{ value: GroupFilterValue; label: string }> =
  [
    { value: "semua", label: "Semua Kategori" },
    { value: "plastik", label: BANK_SAMPAH_GROUP_LABELS.plastik },
    { value: "kertas", label: BANK_SAMPAH_GROUP_LABELS.kertas },
    { value: "logam_kaca", label: BANK_SAMPAH_GROUP_LABELS.logam_kaca },
    { value: "lainnya", label: BANK_SAMPAH_GROUP_LABELS.lainnya },
  ];

const GROUP_BADGE_COLORS: Record<
  BankSampahCategoryGroup,
  "primary" | "info" | "warning" | "gray"
> = {
  plastik: "primary",
  kertas: "info",
  logam_kaca: "warning",
  lainnya: "gray",
};

function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

export default function CategoryTable({
  items,
  periodeLabel,
}: CategoryTableProps) {
  const [selectedGroup, setSelectedGroup] = useState<GroupFilterValue>("semua");
  const [requestedPage, setRequestedPage] = useState<number>(1);

  const filteredItems = useMemo(() => {
    if (selectedGroup === "semua") {
      return items;
    }
    return items.filter((item) => item.kelompok === selectedGroup);
  }, [items, selectedGroup]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = clampPaginationPage(requestedPage, totalItems, PAGE_SIZE);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredItems, startIndex],
  );

  const overallTotals = useMemo(
    () => calculateBankSampahCategoryTotal(items),
    [items],
  );
  const groupTotals = useMemo(
    () => calculateBankSampahCategoryTotal(filteredItems),
    [filteredItems],
  );

  const visiblePages = useMemo(
    () => getVisiblePageNumbers(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const displayStart = totalItems > 0 ? startIndex + 1 : 0;
  const displayEnd = Math.min(startIndex + PAGE_SIZE, totalItems);

  const handleGroupChange = (group: GroupFilterValue) => {
    setSelectedGroup(group);
    setRequestedPage(1);
  };

  const handlePageChange = (page: number) => {
    setRequestedPage(clampPaginationPage(page, totalItems, PAGE_SIZE));
  };

  return (
    <div className="space-y-4">
      {/* Filter Kelompok Kategori */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {GROUP_FILTER_OPTIONS.map((option) => {
            const isActive = selectedGroup === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={isActive ? "default" : "outline"}
                onClick={() => handleGroupChange(option.value)}
                className="text-xs"
              >
                {option.label}
              </Button>
            );
          })}
        </div>

        <span className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Periode: {periodeLabel}
        </span>
      </div>

      {/* Tabel Responsif */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <Table className="divide-y divide-gray-200 dark:divide-gray-800">
          <TableHeader className="bg-gray-50/80 dark:bg-white/[0.03]">
            <TableRow className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              <TableCell isHeader className="py-3.5 ps-4 pe-4 text-start">
                Kategori Sampah
              </TableCell>
              <TableCell isHeader className="px-4 py-3.5 text-start">
                Kelompok
              </TableCell>
              <TableCell isHeader className="px-4 py-3.5 text-end">
                Total Berat (kg)
              </TableCell>
              <TableCell isHeader className="px-4 py-3.5 text-end">
                Porsi (%)
              </TableCell>
              <TableCell isHeader className="px-4 py-3.5 text-end">
                vs Bulan Lalu
              </TableCell>
              <TableCell isHeader className="py-3.5 ps-4 pe-4 text-end">
                Frekuensi Setoran
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800/70">
            {paginatedItems.map((item) => {
              const sharePct = calculateCategoryShare(
                item.beratKg,
                overallTotals.totalBeratKg,
              );
              const delta =
                item.beratKg !== null && item.beratBulanLaluKg !== null
                  ? calculateDelta(item.beratKg, item.beratBulanLaluKg)
                  : null;

              return (
                <TableRow
                  key={item.id}
                  className="transition-colors hover:bg-gray-50/70 dark:hover:bg-white/[0.02]"
                >
                  {/* Kategori Sampah */}
                  <TableCell className="py-3.5 ps-4 pe-4">
                    <div>
                      <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                        {item.namaKategori}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-gray-400 dark:text-gray-500">
                        {item.kode}
                      </p>
                    </div>
                  </TableCell>

                  {/* Kelompok */}
                  <TableCell className="px-4 py-3.5">
                    <Badge
                      variant="light"
                      color={GROUP_BADGE_COLORS[item.kelompok]}
                      size="sm"
                    >
                      {BANK_SAMPAH_GROUP_LABELS[item.kelompok]}
                    </Badge>
                  </TableCell>

                  {/* Total Berat (BR-07: 0 kg nyata vs null Data tidak tersedia) */}
                  <TableCell className="px-4 py-3.5 text-end text-sm font-semibold tabular-nums text-gray-800 dark:text-white/90">
                    {item.beratKg !== null ? (
                      formatWeightKg(item.beratKg)
                    ) : (
                      <Badge variant="light" color="gray" size="sm">
                        Data tidak tersedia
                      </Badge>
                    )}
                  </TableCell>

                  {/* Porsi % */}
                  <TableCell className="px-4 py-3.5 text-end text-xs tabular-nums text-gray-600 dark:text-gray-300">
                    {sharePct !== null ? (
                      formatPercentage(sharePct)
                    ) : (
                      <span className="inline-flex items-center gap-1 text-gray-400 dark:text-gray-500">
                        <MinusIcon className="size-3.5" />
                        <span className="sr-only">Data tidak tersedia</span>
                      </span>
                    )}
                  </TableCell>

                  {/* Perubahan vs Bulan Lalu */}
                  <TableCell className="px-4 py-3.5 text-end text-xs font-semibold tabular-nums">
                    {delta !== null && delta.percentage !== null ? (
                      <span
                        className={
                          delta.absolute > 0
                            ? "inline-flex items-center justify-end gap-0.5 text-green-600 dark:text-green-400"
                            : delta.absolute < 0
                              ? "inline-flex items-center justify-end gap-0.5 text-red-600 dark:text-red-400"
                              : "inline-flex items-center justify-end gap-0.5 text-gray-500 dark:text-gray-400"
                        }
                      >
                        {delta.absolute > 0 ? (
                          <ArrowUpIcon className="size-3.5" />
                        ) : delta.absolute < 0 ? (
                          <ArrowDownIcon className="size-3.5" />
                        ) : (
                          <MinusIcon className="size-3.5" />
                        )}
                        <span>{formatPercentageDelta(delta.percentage)}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-end text-gray-400 dark:text-gray-500">
                        <MinusIcon className="size-3.5" />
                      </span>
                    )}
                  </TableCell>

                  {/* Frekuensi Setoran Agregat */}
                  <TableCell className="py-3.5 ps-4 pe-4 text-end text-xs tabular-nums text-gray-700 dark:text-gray-300">
                    {item.jumlahSetoran !== null ? (
                      `${formatNumber(item.jumlahSetoran)} setoran`
                    ) : (
                      <Badge variant="light" color="gray" size="sm">
                        Data tidak tersedia
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}

            {/* Baris Ringkasan Total Kelompok Aktif */}
            <TableRow className="bg-gray-50/90 font-semibold dark:bg-white/[0.04]">
              <TableCell
                className="py-3.5 ps-4 pe-4 text-xs text-gray-800 dark:text-white/90"
                colSpan={2}
              >
                Total{" "}
                {selectedGroup === "semua"
                  ? "Seluruh Kategori"
                  : BANK_SAMPAH_GROUP_LABELS[selectedGroup]}{" "}
                ({totalItems} kategori)
              </TableCell>
              <TableCell className="px-4 py-3.5 text-end text-sm tabular-nums text-gray-900 dark:text-white">
                {groupTotals.totalBeratKg !== null ? (
                  formatWeightKg(groupTotals.totalBeratKg)
                ) : (
                  <Badge variant="light" color="gray" size="sm">
                    Data tidak tersedia
                  </Badge>
                )}
              </TableCell>
              <TableCell className="px-4 py-3.5 text-end text-xs tabular-nums text-gray-700 dark:text-gray-300">
                {formatPercentage(
                  calculateCategoryShare(
                    groupTotals.totalBeratKg,
                    overallTotals.totalBeratKg,
                  ),
                )}
              </TableCell>
              <TableCell className="px-4 py-3.5 text-end text-xs text-gray-400 dark:text-gray-500">
                —
              </TableCell>
              <TableCell className="py-3.5 ps-4 pe-4 text-end text-xs tabular-nums text-gray-800 dark:text-white/90">
                {groupTotals.totalSetoran !== null
                  ? `${formatNumber(groupTotals.totalSetoran)} setoran`
                  : "Data tidak tersedia"}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Footer Paginasi Terpadu (AGENTS.md §4.F) */}
      <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
        <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Menampilkan {displayStart}–{displayEnd} dari {totalItems} kategori
        </p>

        {totalPages > 1 ? (
          <div className="flex items-center">
            {/* Mobile Compact Stepper (< sm) */}
            <div className="flex items-center gap-2 sm:hidden">
              <span className="text-xs font-medium text-gray-600 tabular-nums dark:text-gray-300">
                Hal. {currentPage} dari {totalPages}
              </span>
              <Pagination className="w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      size="icon"
                      disabled={currentPage <= 1}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage - 1);
                      }}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      size="icon"
                      disabled={currentPage >= totalPages}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>

            {/* Desktop Full Pagination (>= sm) */}
            <div className="hidden sm:block">
              <Pagination className="w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      text="Sebelumnya"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage - 1);
                      }}
                    />
                  </PaginationItem>

                  {visiblePages.map((entry, idx) =>
                    entry === "ellipsis" ? (
                      <PaginationItem key={`ellipsis-${idx}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={`page-${entry}`}>
                        <PaginationLink
                          href="#"
                          isActive={entry === currentPage}
                          className="tabular-nums"
                          onClick={(e) => {
                            e.preventDefault();
                            handlePageChange(entry);
                          }}
                        >
                          {entry}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      text="Berikutnya"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
