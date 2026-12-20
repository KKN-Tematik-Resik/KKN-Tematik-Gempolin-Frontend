"use client";

import { Badge } from "@/components/ui/badge";
import type { GempolinKomposisiSummary, JenisSampah } from "@/types/gempolin";
import { formatNumber, formatWeightKg } from "@/utils";
import React from "react";

export interface GempolinStatusBar {
  status: "terolah" | "diproses" | "menunggu" | "ditolak" | "belum_terolah";
  label: string;
  count: number | null; // null = status belum dikirim API
  persentase: number | null;
}

export interface GempolinOperationalBreakdownProps {
  statusList: GempolinStatusBar[];
  komposisiList: GempolinKomposisiSummary[];
}

const STATUS_BAR_COLOR: Record<GempolinStatusBar["status"], string> = {
  terolah: "bg-brand-600 dark:bg-brand-500",
  diproses: "bg-blue-500 dark:bg-blue-400",
  menunggu: "bg-amber-500 dark:bg-amber-400",
  ditolak: "bg-red-500 dark:bg-red-400",
  belum_terolah: "bg-gray-400 dark:bg-gray-500",
};

const JENIS_BAR_COLOR: Record<JenisSampah, string> = {
  organik: "bg-brand-600 dark:bg-brand-500",
  anorganik: "bg-blue-500 dark:bg-blue-400",
  residu: "bg-amber-500 dark:bg-amber-400",
  lainnya: "bg-gray-400 dark:bg-gray-500",
};

export default function GempolinOperationalBreakdown({
  statusList,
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
                  {item.count === null ? (
                    <span className="text-gray-500 dark:text-gray-400">Belum tersedia</span>
                  ) : (
                    <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                      {formatNumber(item.count)} request{" "}
                      <span className="font-normal text-gray-500 dark:text-gray-400">
                        {item.persentase === null ? "(Data tidak tersedia)" : `(${item.persentase}%)`}
                      </span>
                    </span>
                  )}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-all ${STATUS_BAR_COLOR[item.status]}`}
                    style={{ width: `${Math.min(item.persentase ?? 0, 100)}%` }}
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
            <p className="flex h-24 items-center justify-center text-center text-xs text-gray-500 dark:text-gray-400">
              Data metode pengolahan tidak tersedia dari sumber.
            </p>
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
                Proporsi organik, anorganik, dan lainnya
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3.5">
            {komposisiList.length === 0 ? (
              <p className="flex h-24 items-center justify-center text-center text-xs text-gray-500 dark:text-gray-400">
                Data tidak tersedia
              </p>
            ) : null}
            {komposisiList.map((item) => (
              <div key={item.jenis} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                  <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                    {formatWeightKg(item.totalTerolah)}{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">
                      {item.persentase === null ? "Data tidak tersedia" : `(${item.persentase}%)`}
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-all ${JENIS_BAR_COLOR[item.jenis]}`}
                    style={{
                      width: item.persentase === null ? "0%" : `${Math.min(item.persentase, 100)}%`,
                    }}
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
