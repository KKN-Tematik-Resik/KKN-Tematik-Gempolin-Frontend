"use client";

import { Badge } from "@/components/ui/badge";
import type {
  GempolinKomposisiSummary,
  GempolinMetodeSummary,
  GempolinStatusSummary,
  JenisSampah,
  RequestStatus,
} from "@/types/gempolin";
import { formatNumber, formatWeightKg } from "@/utils";
import React from "react";

export interface GempolinOperationalBreakdownProps {
  statusList: GempolinStatusSummary[];
  metodeList: GempolinMetodeSummary[];
  komposisiList: GempolinKomposisiSummary[];
}

const STATUS_BAR_COLOR: Record<RequestStatus, string> = {
  selesai: "bg-brand-600 dark:bg-brand-500",
  diproses: "bg-blue-500 dark:bg-blue-400",
  menunggu: "bg-amber-500 dark:bg-amber-400",
  ditolak: "bg-red-500 dark:bg-red-400",
};

const JENIS_BAR_COLOR: Record<JenisSampah, string> = {
  organik: "bg-brand-600 dark:bg-brand-500",
  anorganik: "bg-blue-500 dark:bg-blue-400",
  residu: "bg-amber-500 dark:bg-amber-400",
};

export default function GempolinOperationalBreakdown({
  statusList,
  metodeList,
  komposisiList,
}: GempolinOperationalBreakdownProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Blok 1: Request per Status (FR-31: Informasi / Read-Only) */}
      <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Request per Status
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Distribusi status permintaan layanan
              </p>
            </div>
            <Badge color="light" size="sm" variant="light">
              Baca Saja
            </Badge>
          </div>

          <div className="mt-4 space-y-3.5">
            {statusList.map((item) => (
              <div key={item.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                  <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                    {formatNumber(item.count)} request{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">
                      ({item.persentase}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-all ${STATUS_BAR_COLOR[item.status]}`}
                    style={{ width: `${Math.min(item.persentase, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Blok 2: Rincian per Metode Pengolahan */}
      <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Rincian per Metode Pengolahan
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Volume terolah dan jumlah request per metode
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3.5">
            {metodeList.map((item) => (
              <div key={item.metode} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                  <span className="shrink-0 font-semibold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(item.totalTerolah)}{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">
                      · {formatNumber(item.totalRequest)} req ({item.persentase}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all dark:bg-brand-500"
                    style={{ width: `${Math.min(item.persentase, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Blok 3: Komposisi Jenis Sampah */}
      <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Komposisi Jenis Sampah
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Proporsi organik, anorganik, dan residu
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3.5">
            {komposisiList.map((item) => (
              <div key={item.jenis} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                  <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(item.totalTerolah)}{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">
                      ({item.persentase}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-all ${JENIS_BAR_COLOR[item.jenis]}`}
                    style={{ width: `${Math.min(item.persentase, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
