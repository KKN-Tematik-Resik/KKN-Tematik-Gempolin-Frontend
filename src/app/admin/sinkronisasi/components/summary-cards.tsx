import { Card } from "@/components/ui/card";
import { AlertIcon, CheckCircleIcon, UploadIcon } from "@/icons";
import type { SyncSummaryStats } from "@/types/sinkronisasi";
import { cn, formatNumber } from "@/utils";

export interface SummaryCardsProps {
  stats: SyncSummaryStats;
}

export default function SummaryCards({ stats }: SummaryCardsProps) {
  const hasOutdated = stats.sumberPerluPembaruan > 0;
  const hasSources = stats.totalSumber > 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
      {/* Kartu 1: Status Kemutakhiran Sumber */}
      <Card className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              hasOutdated
                ? "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
                : "bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400",
            )}
          >
            {hasOutdated ? (
              <AlertIcon className="size-6" />
            ) : (
              <CheckCircleIcon className="size-6" />
            )}
          </div>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Status Operasional
          </span>
        </div>

        <div className="mt-4">
          <p className="text-xs font-normal text-gray-500 dark:text-gray-400">
            Sumber dengan Data Aktif
          </p>
          <h4 className="mt-1 text-xl font-bold tabular-nums text-gray-800 sm:text-2xl dark:text-white/90">
            {formatNumber(stats.sumberMutakhir)} dari{" "}
            {formatNumber(stats.totalSumber)} Sumber Aktif
          </h4>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {!hasSources ? (
              <span>Belum ada sumber data terintegrasi.</span>
            ) : hasOutdated ? (
              <span className="inline-flex items-center gap-1 font-medium tabular-nums text-amber-600 dark:text-amber-400">
                <AlertIcon className="size-3.5 shrink-0" />
                <span>
                  {formatNumber(stats.sumberPerluPembaruan)} sumber belum
                  memiliki data aktif
                </span>
              </span>
            ) : (
              <span className="font-medium text-green-700 dark:text-green-400">
                Seluruh sumber terintegrasi memiliki data aktif
              </span>
            )}
          </p>
        </div>
      </Card>

      {/* Kartu 2: Sumber dengan percobaan impor terakhir bulan ini (API hanya mengirim satu per sumber) */}
      <Card className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
            <UploadIcon className="size-6" />
          </div>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Log Pembaruan
          </span>
        </div>

        <div className="mt-4">
          <p className="text-xs font-normal text-gray-500 dark:text-gray-400">
            Sumber dengan percobaan impor terakhir bulan ini
          </p>
          {stats.totalImporBulanIni > 0 ? (
            <h4 className="mt-1 text-xl font-bold tabular-nums text-gray-800 sm:text-2xl dark:text-white/90">
              {formatNumber(stats.totalImporBulanIni)} Sumber
            </h4>
          ) : (
            <h4 className="mt-1 text-base font-semibold text-gray-600 dark:text-gray-300">
              Belum ada percobaan impor bulan ini
            </h4>
          )}
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Dihitung dari percobaan terakhir tiap sumber (bulan WIB), bukan seluruh riwayat impor.
          </p>
        </div>
      </Card>
    </div>
  );
}
