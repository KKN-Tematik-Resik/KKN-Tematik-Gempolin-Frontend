import type {
  ActivityFilterType,
  AggregatedIndicator,
  ObjectFilterType,
  PublicParticipationIndicators,
} from "@/types/public-dashboard";
import IndicatorHelp from "./indicator-help";

interface ParticipationSectionProps {
  available: boolean;
  totalRumah: number | null;
  totalKk: number | null;
  totalWarga: number | null;
  indicators: PublicParticipationIndicators;
  objek: ObjectFilterType;
  aktivitas: ActivityFilterType;
}

const percent = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const OBJECT_TEXT: Record<ObjectFilterType, { label: string; unit: string }> = {
  rumah: { label: "Rumah", unit: "Hunian" },
  kk: { label: "Kepala Keluarga", unit: "KK" },
  warga: { label: "Warga", unit: "Jiwa" },
};

function getFocusedIndicator(
  indicators: PublicParticipationIndicators,
  objek: ObjectFilterType,
  aktivitas: ActivityFilterType,
): AggregatedIndicator {
  if (objek === "kk") {
    return aktivitas === "memilah"
      ? indicators.kkMemilah
      : indicators.kkMengolah;
  }
  if (objek === "warga") {
    return aktivitas === "memilah"
      ? indicators.wargaMemilah
      : indicators.wargaMengolah;
  }
  return aktivitas === "memilah"
    ? indicators.rumahMemilah
    : indicators.rumahMengolah;
}

export default function ParticipationSection({
  available,
  totalRumah,
  totalKk,
  totalWarga,
  indicators,
  objek,
  aktivitas,
}: ParticipationSectionProps) {
  const objInfo = OBJECT_TEXT[objek];
  const focused = getFocusedIndicator(indicators, objek, aktivitas);
  const actLabel = aktivitas === "memilah" ? "Memilah" : "Mengolah";

  const demographicMetrics = [
    {
      label: "Rumah Terdata",
      value: totalRumah,
      unit: "Hunian",
      helpTitle: "Rumah Terdata",
      helpDesc:
        "Jumlah unit hunian terdata pada wilayah terpilih (tanpa nomor rumah atau alamat pribadi).",
    },
    {
      label: "Kepala Keluarga",
      value: totalKk,
      unit: "KK",
      helpTitle: "Kepala Keluarga (KK)",
      helpDesc: "Total KK terdata pada wilayah terpilih.",
    },
    {
      label: "Warga Terdata",
      value: totalWarga,
      unit: "Jiwa",
      helpTitle: "Warga Terdata",
      helpDesc: "Total penduduk (jiwa) terdata pada wilayah terpilih.",
    },
  ];

  const rows = [
    {
      key: "rumah" as const,
      label: "Rumah",
      unit: "hunian",
      memilah: indicators.rumahMemilah,
      mengolah: indicators.rumahMengolah,
    },
    {
      key: "kk" as const,
      label: "Kepala Keluarga",
      unit: "KK",
      memilah: indicators.kkMemilah,
      mengolah: indicators.kkMengolah,
    },
    {
      key: "warga" as const,
      label: "Warga",
      unit: "jiwa",
      memilah: indicators.wargaMemilah,
      mengolah: indicators.wargaMengolah,
    },
  ];

  return (
    <section
      aria-label="Demografi dan Partisipasi Mandiri Warga"
      className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-4 dark:border-gray-800">
        <h2 className="text-base font-bold text-gray-900 sm:text-lg dark:text-white">
          Partisipasi Warga
        </h2>
        <IndicatorHelp
          title="Partisipasi Pilah & Olah"
          description="Agregasi RW dan Kelurahan dihitung dari total pembilang seluruh RT dibagi total penyebut seluruh RT."
          formula="(Σ Pembilang RT / Σ Penyebut RT) × 100%"
        />
      </div>

      {!available ? (
        <div className="mt-5 flex flex-1 items-center justify-center rounded-xl border border-dashed border-gray-200 p-6 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
          Data belum tersedia untuk demografi dan partisipasi pada periode ini.
        </div>
      ) : (
        <div className="mt-5 flex-1 space-y-5">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-gray-100 pb-5 sm:grid-cols-4 dark:border-gray-800">
            {demographicMetrics.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {item.label}
                  </span>
                  <IndicatorHelp
                    title={item.helpTitle}
                    description={item.helpDesc}
                  />
                </div>
                {item.value === null ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Data belum tersedia
                  </p>
                ) : (
                  <p className="text-2xl font-bold text-gray-900 tabular-nums dark:text-white">
                    {item.value.toLocaleString("id-ID")}{" "}
                    <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                      {item.unit}
                    </span>
                  </p>
                )}
              </div>
            ))}

            <div className="space-y-1">
              <div className="flex items-center gap-1">
                <span className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                  {objInfo.label} {actLabel}
                </span>
                <IndicatorHelp
                  title={`Capaian ${objInfo.label} ${actLabel}`}
                  description={`Persentase ${objInfo.label.toLowerCase()} yang aktif ${actLabel.toLowerCase()} sampah secara mandiri.`}
                  formula="(Jumlah Memenuhi / Total Terdata) × 100%"
                />
              </div>
              {focused.percentage === null ? (
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Data tidak tersedia
                </p>
              ) : (
                <div>
                  <p className="text-2xl font-bold text-brand-600 tabular-nums dark:text-brand-400">
                    {percent.format(focused.percentage)}%
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
                    {focused.numerator.toLocaleString("id-ID")} /{" "}
                    {focused.denominator.toLocaleString("id-ID")} {objInfo.unit}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {rows.map((row) => {
              const isSelectedObj = objek === row.key;
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-1 gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-11 sm:items-center"
                >
                  <div className="flex items-baseline justify-between sm:col-span-3 sm:block">
                    <p
                      className={`text-sm ${
                        isSelectedObj
                          ? "font-bold text-brand-700 dark:text-brand-400"
                          : "font-semibold text-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {row.label}
                    </p>
                    <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
                      {row.memilah.denominator > 0
                        ? `${row.memilah.denominator.toLocaleString("id-ID")} ${row.unit}`
                        : "Data tidak tersedia"}
                    </p>
                  </div>

                  <div className="space-y-1.5 sm:col-span-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-300">
                        Memilah
                      </span>
                      <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                        {row.memilah.percentage !== null
                          ? `${percent.format(row.memilah.percentage)}%`
                          : "Data tidak tersedia"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
                        style={{
                          width: `${Math.min(100, Math.max(0, row.memilah.percentage ?? 0))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:col-span-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-300">
                        Mengolah
                      </span>
                      <span className="font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                        {row.mengolah.percentage !== null
                          ? `${percent.format(row.mengolah.percentage)}%`
                          : "Data tidak tersedia"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-sky-600 transition-all dark:bg-sky-400"
                        style={{
                          width: `${Math.min(100, Math.max(0, row.mengolah.percentage ?? 0))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
