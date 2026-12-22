"use client";

import { PaginationControls } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ChevronDownIcon, ChevronRightIcon, InfoCircleIcon } from "@/icons";
import type { GempolinRtSummary } from "@/types/gempolin";
import { cn, formatNumber, formatWeightKg } from "@/utils";
import React, { useMemo, useState } from "react";

const PAGE_SIZE = 10;

export interface GempolinRtTableProps {
  data: GempolinRtSummary[];
  publicView?: boolean;
}

// Jumlah komposisi: null bila salah satu RT belum punya data dari sumber.
const sumKg = (a: number | null, b: number | null) => (a === null || b === null ? null : a + b);
const kgOrDash = (v: number | null) => (v === null ? "—" : formatWeightKg(v));

interface GempolinRwGroup {
  rwId: string;
  rwNama: string;
  totalRequest: number;
  totalTerolah: number;
  totalVerifikasi: number;
  organikKg: number | null;
  anorganikKg: number | null;
  residuKg: number | null;
  daftarRt: GempolinRtSummary[];
}

function getSelisihBadgeClass(selisih: number, isTotal = false): string {
  if (selisih > 0) {
    return isTotal
      ? "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300"
      : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400";
  }
  if (selisih < 0) {
    return isTotal
      ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
      : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400";
  }
  return isTotal
    ? "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
    : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
}

export default function GempolinRtTable({ data, publicView = false }: GempolinRtTableProps) {
  const groupedByRw = useMemo<GempolinRwGroup[]>(() => {
    const map = new Map<string, GempolinRwGroup>();
    for (const row of data) {
      const group = map.get(row.rwId);
      if (group) {
        group.totalRequest += row.totalRequest;
        group.totalTerolah += row.totalTerolah;
        group.totalVerifikasi += row.totalVerifikasi;
        group.organikKg = sumKg(group.organikKg, row.organikKg);
        group.anorganikKg = sumKg(group.anorganikKg, row.anorganikKg);
        group.residuKg = sumKg(group.residuKg, row.residuKg);
        group.daftarRt.push(row);
      } else {
        map.set(row.rwId, {
          rwId: row.rwId,
          rwNama: row.rwNama,
          totalRequest: row.totalRequest,
          totalTerolah: row.totalTerolah,
          totalVerifikasi: row.totalVerifikasi,
          organikKg: row.organikKg,
          anorganikKg: row.anorganikKg,
          residuKg: row.residuKg,
          daftarRt: [row],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.rwId.localeCompare(b.rwId),
    );
  }, [data]);

  const [expandedRws, setExpandedRws] = useState<Set<string>>(
    () => new Set(groupedByRw.slice(0, 1).map((rw) => rw.rwId)),
  );

  const toggleRw = (rwId: string) => {
    setExpandedRws((prev) => {
      const next = new Set(prev);
      if (next.has(rwId)) {
        next.delete(rwId);
      } else {
        next.add(rwId);
      }
      return next;
    });
  };

  const [requestedPage, setPage] = useState(1);
  const totalPages = Math.ceil(groupedByRw.length / PAGE_SIZE);
  const page = Math.min(requestedPage, Math.max(1, totalPages));
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, groupedByRw.length);
  const visibleRws = publicView ? groupedByRw : groupedByRw.slice(start, end);

  const allExpanded = groupedByRw.length > 0 &&
    groupedByRw.every((rw) => expandedRws.has(rw.rwId));

  const toggleExpandAll = () => {
    setExpandedRws((previous) => {
      const next = new Set(previous);
      for (const rw of groupedByRw) {
        if (allExpanded) next.delete(rw.rwId);
        else next.add(rw.rwId);
      }
      return next;
    });
  };

  // Hitung agregasi total tingkat kelurahan
  const totals = useMemo(() => {
    return data.reduce(
      (acc, curr) => ({
        totalRequest: acc.totalRequest + curr.totalRequest,
        totalTerolah: acc.totalTerolah + curr.totalTerolah,
        totalVerifikasi: acc.totalVerifikasi + curr.totalVerifikasi,
        organikKg: sumKg(acc.organikKg, curr.organikKg),
        anorganikKg: sumKg(acc.anorganikKg, curr.anorganikKg),
        residuKg: sumKg(acc.residuKg, curr.residuKg),
      }),
      {
        totalRequest: 0,
        totalTerolah: 0,
        totalVerifikasi: 0,
        organikKg: 0 as number | null,
        anorganikKg: 0 as number | null,
        residuKg: 0 as number | null,
      },
    );
  }, [data]);

  const totalSelisih = totals.totalVerifikasi - totals.totalTerolah;

  if (data.length === 0) return <Badge color="gray" size="sm">Data tidak tersedia</Badge>;

  return (
    <div className="space-y-3">
      {!publicView ? (
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span className="tabular-nums">
            Cakupan: {groupedByRw.length} RW · {data.length} RT terdata
          </span>
          <button
            type="button"
            onClick={toggleExpandAll}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            {allExpanded ? "Tutup Semua RT" : "Buka Semua RT"}
          </button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 bg-gray-50/75 dark:border-gray-800 dark:bg-gray-900/40">
              <TableRow>
                <TableCell
                  isHeader
                  className="py-3 ps-5 pe-4 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase sm:ps-6 dark:text-gray-400"
                >
                  Wilayah (RW / RT)
                </TableCell>
                <TableCell
                  isHeader
                  className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                >
                  {publicView ? "Total Permintaan" : "Total Request"}
                </TableCell>
                {!publicView ? (
                  <>
                    <TableCell
                      isHeader
                      className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                    >
                      Organik
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                    >
                      Anorganik
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                    >
                      Residu
                    </TableCell>
                  </>
                ) : null}
                <TableCell
                  isHeader
                  className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                >
                  Total Terolah
                </TableCell>
                <TableCell
                  isHeader
                  className="px-4 py-3 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger
                          type="button"
                          className="inline-flex cursor-help items-center gap-1 font-semibold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                          <span>Berat Verifikasi</span>
                          <InfoCircleIcon className="size-3.5 text-gray-400 transition-colors hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300" />
                        </TooltipTrigger>
                        <TooltipContent
                          side="top"
                          className="max-w-xs whitespace-normal text-start text-xs leading-relaxed"
                        >
                          Berat setelah verifikasi lapangan. Berbeda dengan
                          Berat Terolah yang mencerminkan hasil olah aktual.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 ps-4 pe-5 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase sm:pe-6 dark:text-gray-400"
                >
                  Selisih
                </TableCell>
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {visibleRws.map((rw) => {
                const isExpanded = expandedRws.has(rw.rwId);
                const rwSelisih = rw.totalVerifikasi - rw.totalTerolah;

                return (
                  <React.Fragment key={rw.rwId}>
                    {/* Baris Induk RW */}
                    {!publicView ? (
                      <TableRow
                        className="bg-gray-50/50 transition-colors hover:bg-gray-100/70 dark:bg-white/[0.02] dark:hover:bg-white/[0.04]"
                      >
                        <TableCell className="py-3.5 ps-5 pe-4 text-start text-sm font-semibold text-gray-900 sm:ps-6 dark:text-white">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleRw(rw.rwId)}
                            className="flex min-h-10 items-center gap-2 rounded-lg text-start tabular-nums focus-visible:outline-2 focus-visible:outline-brand-700 dark:focus-visible:outline-brand-400"
                          >
                            <span className="text-gray-400 dark:text-gray-500">
                              {isExpanded ? (
                                <ChevronDownIcon className="size-4" />
                              ) : (
                                <ChevronRightIcon className="size-4" />
                              )}
                            </span>
                            <span>{rw.rwNama}</span>
                            <span className="text-xs font-normal text-gray-400 tabular-nums dark:text-gray-500">
                              ({rw.daftarRt.length} RT)
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-semibold text-gray-800 tabular-nums dark:text-gray-200">
                          {formatNumber(rw.totalRequest)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-medium text-brand-700 tabular-nums dark:text-brand-400">
                          {kgOrDash(rw.organikKg)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-medium text-blue-600 tabular-nums dark:text-blue-400">
                          {kgOrDash(rw.anorganikKg)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-medium text-amber-600 tabular-nums dark:text-amber-400">
                          {kgOrDash(rw.residuKg)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-semibold text-gray-900 tabular-nums dark:text-white">
                          {formatWeightKg(rw.totalTerolah)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-end text-sm font-semibold text-gray-800 tabular-nums dark:text-gray-200">
                          {formatWeightKg(rw.totalVerifikasi)}
                        </TableCell>
                        <TableCell className="py-3.5 ps-4 pe-5 text-end text-sm font-semibold tabular-nums sm:pe-6">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${getSelisihBadgeClass(rwSelisih)}`}
                          >
                            {rwSelisih > 0 ? `+${formatNumber(rwSelisih)}` : formatNumber(rwSelisih)} kg
                          </span>
                        </TableCell>
                      </TableRow>
                    ) : null}

                    {/* Baris Anak RT */}
                    {publicView || isExpanded
                      ? rw.daftarRt.map((row) => {
                          const hasData = row.totalTerolah != null;
                          const selisih = hasData && row.totalVerifikasi != null
                            ? row.totalVerifikasi - row.totalTerolah
                            : null;

                          return (
                            <TableRow
                              key={row.rtId}
                              className="transition-colors hover:bg-gray-50/60 dark:hover:bg-white/[0.02]"
                            >
                              <TableCell className={cn(
                                "py-3 pe-4 text-start text-sm font-medium text-gray-700 tabular-nums dark:text-gray-300",
                                publicView ? "ps-5 whitespace-nowrap sm:ps-6" : "ps-11 sm:ps-12",
                              )}>
                                {publicView ? row.rwNama + " / " : null}
                                {row.rtNama}
                              </TableCell>
                              <TableCell className="px-4 py-3 text-end text-sm text-gray-700 tabular-nums dark:text-gray-300">
                                {formatNumber(row.totalRequest)}
                              </TableCell>
                              {!publicView ? (
                                <>
                                  <TableCell className="px-4 py-3 text-end text-sm whitespace-nowrap text-gray-700 tabular-nums dark:text-gray-300">
                                    {kgOrDash(row.organikKg)}
                                  </TableCell>
                                  <TableCell className="px-4 py-3 text-end text-sm whitespace-nowrap text-gray-700 tabular-nums dark:text-gray-300">
                                    {kgOrDash(row.anorganikKg)}
                                  </TableCell>
                                  <TableCell className="px-4 py-3 text-end text-sm whitespace-nowrap text-gray-700 tabular-nums dark:text-gray-300">
                                    {kgOrDash(row.residuKg)}
                                  </TableCell>
                                </>
                              ) : null}
                              <TableCell className="px-4 py-3 text-end text-sm font-medium whitespace-nowrap text-gray-900 tabular-nums dark:text-white">
                                {hasData ? (
                                  formatWeightKg(row.totalTerolah)
                                ) : (
                                  <Badge color="warning" size="sm">
                                    Data tidak tersedia
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="px-4 py-3 text-end text-sm whitespace-nowrap text-gray-700 tabular-nums dark:text-gray-300">
                                {formatWeightKg(row.totalVerifikasi)}
                              </TableCell>
                              <TableCell className="py-3 ps-4 pe-5 text-end text-sm font-medium whitespace-nowrap tabular-nums sm:pe-6">
                                {selisih === null ? formatWeightKg(null) : (
                                  <span className={cn(
                                    "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                                    getSelisihBadgeClass(selisih),
                                  )}>
                                    {selisih > 0 ? "+" : null}{formatWeightKg(selisih)}
                                  </span>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      : null}
                  </React.Fragment>
                );
              })}

              {/* Baris Total / Agregasi Kelurahan */}
              {!publicView ? (
                <TableRow className="border-t-2 border-gray-200 bg-gray-50/80 font-semibold dark:border-gray-700 dark:bg-white/[0.04]">
                  <TableCell className="py-3.5 ps-5 pe-4 text-start text-sm font-bold text-gray-900 sm:ps-6 dark:text-white">
                    <div className="flex items-center gap-2">
                      <span>Total Kelurahan</span>
                      <Badge color="primary" size="sm" variant="light">
                        Agregat
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatNumber(totals.totalRequest)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-brand-700 tabular-nums dark:text-brand-400">
                    {kgOrDash(totals.organikKg)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-blue-600 tabular-nums dark:text-blue-400">
                    {kgOrDash(totals.anorganikKg)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-amber-600 tabular-nums dark:text-amber-400">
                    {kgOrDash(totals.residuKg)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-brand-700 tabular-nums dark:text-brand-400">
                    {formatWeightKg(totals.totalTerolah)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-end text-sm font-bold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(totals.totalVerifikasi)}
                  </TableCell>
                  <TableCell className="py-3.5 ps-4 pe-5 text-end text-sm font-bold tabular-nums sm:pe-6">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${getSelisihBadgeClass(totalSelisih, true)}`}
                    >
                      {totalSelisih > 0 ? `+${formatNumber(totalSelisih)}` : formatNumber(totalSelisih)}{" "}
                      kg
                    </span>
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </div>
      {!publicView ? (
        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 tabular-nums dark:text-gray-400">
          <span>Menampilkan {start + 1}–{end} dari {groupedByRw.length} RW</span>
          <PaginationControls page={page} total={totalPages} onPageChange={setPage} />
        </footer>
      ) : null}
    </div>
  );
}
