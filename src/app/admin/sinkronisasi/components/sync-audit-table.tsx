"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { importStatusLabel, isPublishedStatus } from "@/lib/import/schemas";
import { clampAuditPage, filterAuditLogs } from "@/lib/sinkronisasi-service";
import {
  CheckCircleIcon,
  DocIcon,
  FilterIcon,
  OctagonAlertIcon,
} from "@/icons";
import type { SyncAuditLogItem } from "@/types/sinkronisasi";
import { formatNumber } from "@/utils";
import { useMemo, useState } from "react";

export interface SyncAuditTableProps {
  logs: SyncAuditLogItem[];
  sourceNames: string[];
}

type StatusFilterValue = string;
type PageToken = number | "ellipsis-start" | "ellipsis-end";

const PAGE_SIZE = 10;

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilterValue; label: string }> =
  [
    { value: "semua", label: "Semua Status" },
    { value: "published", label: importStatusLabel("published") },
    { value: "rejected", label: importStatusLabel("rejected") },
  ];

function getVisiblePageTokens(
  currentPage: number,
  totalPages: number,
): PageToken[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-end", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}

export default function SyncAuditTable({
  logs,
  sourceNames,
}: SyncAuditTableProps) {
  const [sourceFilter, setSourceFilter] = useState<string>("semua");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("semua");
  const [requestedPage, setRequestedPage] = useState<number>(1);

  const sourceSelectItems = useMemo(
    () => [
      { value: "semua", label: "Semua Sumber Data" },
      ...sourceNames.map((name) => ({ value: name, label: name })),
    ],
    [sourceNames],
  );

  const filteredLogs = useMemo(
    () => filterAuditLogs(logs, { sourceFilter, statusFilter }),
    [logs, sourceFilter, statusFilter],
  );

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = clampAuditPage(requestedPage, totalItems, PAGE_SIZE);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedLogs = useMemo(
    () => filteredLogs.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredLogs, startIndex],
  );

  const visiblePages = useMemo(
    () => getVisiblePageTokens(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const displayStart = totalItems > 0 ? startIndex + 1 : 0;
  const displayEnd = Math.min(startIndex + PAGE_SIZE, totalItems);
  const isFiltered = sourceFilter !== "semua" || statusFilter !== "semua";

  const handleSourceChange = (value: string | null) => {
    if (value) {
      setSourceFilter(value);
      setRequestedPage(1);
    }
  };

  const handleStatusChange = (value: StatusFilterValue) => {
    setStatusFilter(value);
    setRequestedPage(1);
  };

  const handleResetFilters = () => {
    setSourceFilter("semua");
    setStatusFilter("semua");
    setRequestedPage(1);
  };

  const handlePageChange = (page: number) => {
    setRequestedPage(clampAuditPage(page, totalItems, PAGE_SIZE));
  };

  return (
    <Card className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs lg:p-6 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-col gap-1 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
          Riwayat Pembaruan &amp; Audit Log Transaksi
        </h3>
        <p className="text-xs text-gray-500 sm:text-sm dark:text-gray-400">
          Catatan riil setiap aktivitas impor berkas. Seluruh transaksi bersifat
          atomik dengan rollback penuh apabila ditemukan kesalahan.
        </p>
      </div>

      {/* Bar Filter Sumber & Status */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTER_OPTIONS.map((option) => {
            const isActive = statusFilter === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={isActive ? "default" : "outline"}
                aria-pressed={isActive}
                onClick={() => handleStatusChange(option.value)}
                className="text-xs"
              >
                {option.label}
              </Button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full min-w-52 sm:w-64">
            <Select
              items={sourceSelectItems}
              value={sourceFilter}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  handleSourceChange(value);
                }
              }}
            >
              <SelectTrigger size="sm" aria-label="Saring berdasarkan sumber data">
                <SelectValue placeholder="Semua Sumber Data" />
              </SelectTrigger>
              <SelectContent>
                {sourceSelectItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isFiltered ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="gap-1.5 text-xs"
            >
              <FilterIcon className="size-3.5" />
              <span>Atur Ulang</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Tabel Responsif */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <Table className="divide-y divide-gray-200 dark:divide-gray-800">
          <TableHeader className="bg-gray-50/80 dark:bg-white/3">
            <TableRow className="text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-4 pe-4 text-start"
              >
                Waktu Impor (WIB)
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Nama Berkas &amp; Catatan
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Sumber Modul
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Admin Pelaksana
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-4 py-3.5 text-start"
              >
                Hasil Baris Data
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-4 pe-4 text-end"
              >
                Status Transaksi
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800/60">
            {paginatedLogs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  Tidak ada riwayat pembaruan yang sesuai dengan filter saat
                  ini.
                </TableCell>
              </TableRow>
            ) : (
              paginatedLogs.map((log) => (
                <TableRow
                  key={log.id}
                  className="transition-colors hover:bg-gray-50/70 dark:hover:bg-white/2"
                >
                  {/* Waktu Impor */}
                  <TableCell className="whitespace-nowrap py-4 ps-4 pe-4 text-xs font-medium tabular-nums text-gray-700 dark:text-gray-300">
                    {log.waktuImpor}
                  </TableCell>

                  {/* Nama Berkas & Catatan */}
                  <TableCell className="px-4 py-4">
                    <div className="flex items-start gap-2">
                      <DocIcon className="mt-0.5 size-4 shrink-0 text-gray-400 dark:text-gray-500" />
                      <div>
                        <span className="block font-mono text-xs font-medium text-gray-800 dark:text-white/90">
                          {log.namaBerkas ?? "—"}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                          {log.catatan || "-"}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Sumber Modul */}
                  <TableCell className="whitespace-nowrap px-4 py-4 text-xs font-medium text-gray-600 dark:text-gray-400">
                    {log.sumberData}
                  </TableCell>

                  {/* Admin Pelaksana */}
                  <TableCell className="whitespace-nowrap px-4 py-4 text-xs text-gray-700 dark:text-gray-300">
                    {log.adminPelaksana}
                  </TableCell>

                  {/* Hasil Baris Data */}
                  <TableCell className="whitespace-nowrap px-4 py-4">
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-medium text-green-600 dark:text-green-400">
                        {formatNumber(log.barisBerhasil)} valid
                      </span>
                      {log.barisDitolak > 0 ? (
                        <>
                          <span className="text-gray-300 dark:text-gray-700">
                            /
                          </span>
                          <span className="font-medium text-red-600 dark:text-red-400">
                            {formatNumber(log.barisDitolak)} ditolak
                          </span>
                        </>
                      ) : null}
                    </div>
                  </TableCell>

                  {/* Status Transaksi */}
                  <TableCell className="whitespace-nowrap py-4 ps-4 pe-4 text-end">
                    {isPublishedStatus(log.status) ? (
                      <Badge variant="light" color="success" size="sm">
                        <CheckCircleIcon className="size-3" />
                        <span>{importStatusLabel(log.status)}</span>
                      </Badge>
                    ) : log.status === "staged" || log.status === "duplicate" ? (
                      <Badge variant="light" color="warning" size="sm">
                        <span>{importStatusLabel(log.status)}</span>
                      </Badge>
                    ) : (
                      <Badge variant="light" color="error" size="sm">
                        <OctagonAlertIcon className="size-3" />
                        <span>{importStatusLabel(log.status)}</span>
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Footer Paginasi Terpadu (AGENTS.md §4.F) */}
      <div className="mt-4 flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
        <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Menampilkan {displayStart}–{displayEnd} dari {totalItems} riwayat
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

                  {visiblePages.map((token) =>
                    token === "ellipsis-start" || token === "ellipsis-end" ? (
                      <PaginationItem key={token}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={`page-${token}`}>
                        <PaginationLink
                          href="#"
                          isActive={token === currentPage}
                          className="tabular-nums"
                          onClick={(e) => {
                            e.preventDefault();
                            handlePageChange(token);
                          }}
                        >
                          {token}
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
    </Card>
  );
}
