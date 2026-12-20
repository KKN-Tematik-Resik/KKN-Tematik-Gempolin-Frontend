import { Badge } from "@/components/ui/badge";
import type { RtMonitoringRow } from "@/types/admin-dashboard";
import { calculateParticipationRate, formatNumber, formatPercentage } from "@/utils";

interface DataQualityOverviewCardProps {
  rows: RtMonitoringRow[];
}

export default function DataQualityOverviewCard({
  rows,
}: DataQualityOverviewCardProps) {
  const totalRt = rows.length;
  const totalRw = new Set(rows.map((r) => r.rw)).size;

  const lengkapCount = rows.filter((r) => r.statusKualitas === "lengkap").length;
  const ditandaiCount = rows.filter(
    (r) => r.statusKualitas === "ditandai",
  ).length;
  const kosongCount = rows.filter((r) => r.statusKualitas === "kosong").length;

  const pct = (n: number) => calculateParticipationRate(n, totalRt);
  const lengkapPct = pct(lengkapCount);

  // Agregasi partisipasi murni dari jumlah pembilang dibagi jumlah penyebut
  const totalRumah = rows.reduce<number | null>(
    (total, row) =>
      row.totalRumah === null ? total : (total ?? 0) + row.totalRumah,
    null,
  );
  const totalMemilah = rows.reduce((s, r) => s + (r.rumahMemilah ?? 0), 0);
  const totalMengolah = rows.reduce((s, r) => s + (r.rumahMengolah ?? 0), 0);
  const rateMemilah = calculateParticipationRate(totalMemilah, totalRumah ?? 0);
  const rateMengolah = calculateParticipationRate(totalMengolah, totalRumah ?? 0);

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div>
        <div className="border-b border-gray-100 pb-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Kelengkapan & Partisipasi Wilayah
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 tabular-nums dark:text-gray-400">
            Cakupan {totalRw} RW · {totalRt} RT Kelurahan Gempolsari
          </p>
        </div>

        {/* Sebaran Status Kualitas Data RT */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-gray-700 dark:text-gray-300">
              Kelengkapan Data RT
            </span>
            {lengkapPct !== null ? (
              <span className="font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                {formatPercentage(lengkapPct)} Lengkap
              </span>
            ) : (
              <Badge variant="light" color="gray" size="sm">
                Data tidak tersedia
              </Badge>
            )}
          </div>

          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${lengkapPct ?? 0}%` }}
            />
            <div
              className="bg-amber-400 transition-all"
              style={{ width: `${pct(ditandaiCount) ?? 0}%` }}
            />
            <div
              className="bg-gray-400 transition-all dark:bg-gray-600"
              style={{ width: `${pct(kosongCount) ?? 0}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-gray-800 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span>Lengkap</span>
              </div>
              <p className="mt-1 text-base font-bold text-gray-900 tabular-nums dark:text-white">
                {lengkapCount}{" "}
                <span className="text-xs font-normal text-gray-400">RT</span>
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-gray-800 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className="size-2 rounded-full bg-amber-400" />
                <span>Belum Lengkap</span>
              </div>
              <p className="mt-1 text-base font-bold text-amber-600 tabular-nums dark:text-amber-400">
                {ditandaiCount}{" "}
                <span className="text-xs font-normal text-gray-400">RT</span>
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-gray-800 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className="size-2 rounded-full bg-gray-400 dark:bg-gray-600" />
                <span>Kosong</span>
              </div>
              <p className="mt-1 text-base font-bold text-gray-700 tabular-nums dark:text-gray-300">
                {kosongCount}{" "}
                <span className="text-xs font-normal text-gray-400">RT</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Ringkasan Agregat Partisipasi Rumah */}
      <div className="mt-5 space-y-2.5 border-t border-gray-100 pt-4 dark:border-gray-800">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">
            Agregat Partisipasi Rumah
          </span>
          <span className="text-end text-gray-500 tabular-nums dark:text-gray-400">
            {totalRumah !== null
              ? `${formatNumber(totalRumah)} rumah terdata`
              : "Data tidak tersedia"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-emerald-50/70 px-3.5 py-2.5 dark:bg-emerald-500/10">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Rumah Memilah
            </span>
            <p className="mt-0.5 text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
              {rateMemilah !== null ? (
                formatPercentage(rateMemilah)
              ) : (
                <Badge
                  variant="light"
                  color="gray"
                  size="sm"
                  className="h-auto max-w-full whitespace-normal"
                >
                  Data tidak tersedia
                </Badge>
              )}
            </p>
          </div>
          <div className="rounded-xl bg-brand-50/70 px-3.5 py-2.5 dark:bg-brand-500/10">
            <span className="text-xs font-medium text-brand-700 dark:text-brand-300">
              Rumah Mengolah
            </span>
            <p className="mt-0.5 text-lg font-bold text-brand-700 tabular-nums dark:text-brand-300">
              {rateMengolah !== null ? (
                formatPercentage(rateMengolah)
              ) : (
                <Badge
                  variant="light"
                  color="gray"
                  size="sm"
                  className="h-auto max-w-full whitespace-normal"
                >
                  Data tidak tersedia
                </Badge>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
