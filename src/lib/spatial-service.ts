// Data partisipasi & geometri peta P-02 dari API (/participation/map), diturunkan di klien tanpa fetch ulang.
import type { MapMeta, MapRegion } from "@/app/peta-partisipasi/map-response";
import type { IndicatorKey, MapGeoJson } from "@/lib/api/report-schemas";
import type {
  ParticipationClass,
  ParticipationIndicatorKey,
  RtFeatureProperties,
  RtIndicatorData,
  RtFullReport,
  RtParticipationRecord,
  RtReportIndicatorItem,
  SpatialSummaryItem,
} from "@/types/spatial";
import {
  calculateParticipationRate,
  getParticipationClass,
  getParticipationClassName,
} from "@/utils/calculations";

export const INDICATOR_TO_API: Record<ParticipationIndicatorKey, IndicatorKey> = {
  rumah_memilah: "houses_sorting",
  rumah_mengolah: "houses_processing",
  kk_memilah: "households_sorting",
  kk_mengolah: "households_processing",
  warga_memilah: "residents_sorting",
  warga_mengolah: "residents_processing",
};

const INDICATOR_KEYS = Object.keys(INDICATOR_TO_API) as ParticipationIndicatorKey[];
export const ALL_CLASSES = [1, 2, 3, 4, 5];
const API_CLASSES = new Map<string, ParticipationClass>([
  ["very_high", 1],
  ["high", 2],
  ["medium", 3],
  ["low", 4],
  ["very_low", 5],
]);
const REGION_CODE = /^\d{1,3}$/;

export function parseIndicator(value?: string | null): ParticipationIndicatorKey {
  return INDICATOR_KEYS.find((key) => key === value) ?? "rumah_memilah";
}

export function parseSpatialFilters(params: Pick<URLSearchParams, "get">) {
  const rawClasses = params.get("kelas") ?? "";
  const selected = /^[1-5](?:,[1-5]){0,4}$/.test(rawClasses)
    ? rawClasses.split(",").map(Number)
    : [];
  const rw = params
    .get("rw")
    ?.trim()
    .match(/^(?:rw\s*)?(\d{1,3})$/i)?.[1];
  return {
    indicator: parseIndicator(params.get("indikator")),
    rw: rw ? toGeoCode("RW", rw) : "all",
    search: (params.get("q") ?? params.get("search") ?? "").slice(0, 50),
    classes: selected.length ? ALL_CLASSES.filter((n) => selected.includes(n)) : ALL_CLASSES,
  };
}

/** Kode API ("1"/"01") → kode peta lama ("RT 001") agar pencocokan fitur tidak berubah. */
export function toGeoCode(prefix: "RT" | "RW", code: string): string {
  return `${prefix} ${code.padStart(3, "0")}`;
}

type SpatialIndicator = RtIndicatorData &
  Partial<Pick<SpatialSummaryItem, "percentage" | "participationClass">>;

export interface SpatialRecord extends RtParticipationRecord {
  indicators: Record<ParticipationIndicatorKey, SpatialIndicator>;
}

function mapIndicator(row: MapRegion, key: IndicatorKey, meta?: MapMeta): SpatialIndicator {
  if (!meta) {
    const { numerator, denominator } = row.indicators[key];
    return { numerator, denominator };
  }
  const selected = meta.selected_indicator === key;
  const value = selected && row.selected_indicator ? row.selected_indicator : row.indicators[key];
  const classification =
    selected && meta.classification_status !== "unavailable" ? row.classification : null;
  const { numerator, denominator } = value;
  const rate = calculateParticipationRate(numerator, denominator);
  const unavailable =
    !value.available ||
    rate === null ||
    classification?.available === false ||
    classification?.code === "unavailable";
  const percentage = unavailable ? null : (value.percent ?? rate);
  const participationClass = unavailable
    ? null
    : (API_CLASSES.get(classification?.code ?? "") ?? getParticipationClass(rate));
  return { numerator, denominator, percentage, participationClass };
}

// Laporan admin tetap dapat memasok pembilang dan penyebut saja. Null dari API berarti data tidak tersedia.
function summarizeIndicator(indicator: SpatialIndicator) {
  const { numerator, denominator } = indicator;
  const percentage =
    indicator.percentage === undefined
      ? calculateParticipationRate(numerator, denominator)
      : indicator.percentage;
  const participationClass =
    indicator.participationClass === undefined
      ? getParticipationClass(percentage)
      : indicator.participationClass;
  return {
    numerator,
    denominator,
    percentage,
    participationClass,
    statusLabel: getParticipationClassName(participationClass),
  };
}

export function toParticipationRecords(regions: MapRegion[], meta?: MapMeta): SpatialRecord[] {
  if (meta?.stats_available === false || meta?.source.available === false) return [];
  return regions.flatMap((row) => {
    const { region, counts } = row;
    return region.level === "rt" &&
      region.rt &&
      region.rw &&
      REGION_CODE.test(region.rt) &&
      REGION_CODE.test(region.rw)
      ? [
          {
            rt: toGeoCode("RT", region.rt),
            rw: toGeoCode("RW", region.rw),
            indicators: Object.fromEntries(
              INDICATOR_KEYS.map((k) => [k, mapIndicator(row, INDICATOR_TO_API[k], meta)]),
            ) as SpatialRecord["indicators"],
            totals: {
              rumah: counts.houses_total,
              kk: counts.households_total,
              warga: counts.residents_total,
            },
          },
        ]
      : [];
  });
}

export interface RtFeatureCollection {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    properties: RtFeatureProperties;
    geometry: MapGeoJson["features"][number]["geometry"];
  }[];
}

/** Hanya geometri + kode wilayah yang dikirim ke klien; angka indikator sudah ada di records. */
export function toRtFeatureCollection(geojson: MapGeoJson): RtFeatureCollection {
  return {
    type: "FeatureCollection",
    features: geojson.features
      .filter(
        ({ properties: { region } }) => REGION_CODE.test(region.rt) && REGION_CODE.test(region.rw),
      )
      .map((f, i) => ({
        type: "Feature",
        properties: {
          OBJECTID: i + 1,
          RT: toGeoCode("RT", f.properties.region.rt),
          RW: toGeoCode("RW", f.properties.region.rw),
        },
        geometry: f.geometry,
      })),
  };
}

/**
 * Daftar RW unik terurut (RW 001 s.d. RW 010)
 */
export function getRwList(records: RtParticipationRecord[]): string[] {
  return Array.from(new Set(records.map((r) => r.rw))).sort();
}

/**
 * Query filter dan transformasi data partisipasi spasial
 */
export function getSpatialParticipationList(
  records: SpatialRecord[],
  params: {
    indicator: ParticipationIndicatorKey;
    rw?: string;
    search?: string;
    classes?: number[];
  },
): SpatialSummaryItem[] {
  const { indicator, rw, search, classes } = params;
  const q = search
    ?.trim()
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/\b(RT|RW)\s*(0*[1-9]\d*)\b/g, (_, prefix: "RT" | "RW", code: string) =>
      toGeoCode(prefix, code),
    );

  return records.flatMap((record) => {
    if (rw && rw !== "all" && record.rw !== rw) return [];
    if (q && !`${record.rt} ${record.rw}`.includes(q) && !`${record.rw} ${record.rt}`.includes(q))
      return [];
    const ind = summarizeIndicator(record.indicators[indicator]);
    if (
      classes?.length &&
      ind.participationClass !== null &&
      !classes.includes(ind.participationClass)
    )
      return [];
    return [
      {
        rt: record.rt,
        rw: record.rw,
        indicatorKey: indicator,
        ...ind,
      },
    ];
  });
}

const REPORT_INDICATORS: Array<{
  key: ParticipationIndicatorKey;
  label: string;
  objectType: "rumah" | "kk" | "warga";
  activity: "memilah" | "mengolah";
}> = [
  {
    key: "rumah_memilah",
    label: "Rumah Memilah",
    objectType: "rumah",
    activity: "memilah",
  },
  {
    key: "rumah_mengolah",
    label: "Rumah Mengolah",
    objectType: "rumah",
    activity: "mengolah",
  },
  {
    key: "kk_memilah",
    label: "KK Memilah",
    objectType: "kk",
    activity: "memilah",
  },
  {
    key: "kk_mengolah",
    label: "KK Mengolah",
    objectType: "kk",
    activity: "mengolah",
  },
  {
    key: "warga_memilah",
    label: "Warga Memilah",
    objectType: "warga",
    activity: "memilah",
  },
  {
    key: "warga_mengolah",
    label: "Warga Mengolah",
    objectType: "warga",
    activity: "mengolah",
  },
];

/**
 * Mengambil profil komprehensif RT (seluruh demografi & 6 indikator persampahan)
 * Mematuhi BR-01: Tidak ada nama/identitas warga perorangan
 */
export function getRtFullReport(
  records: SpatialRecord[],
  rt: string,
  rw: string,
): RtFullReport | null {
  const normalizedRt = rt.trim().toLowerCase();
  const normalizedRw = rw.trim().toLowerCase();

  const record = records.find(
    (item) =>
      item.rt.trim().toLowerCase() === normalizedRt &&
      item.rw.trim().toLowerCase() === normalizedRw,
  );

  if (!record) {
    return null;
  }

  const indicators: RtReportIndicatorItem[] = REPORT_INDICATORS.map((meta) => {
    return {
      ...meta,
      ...summarizeIndicator(record.indicators[meta.key]),
    };
  });

  return {
    rt: record.rt,
    rw: record.rw,
    demographics: {
      totalRumah: record.totals.rumah,
      totalKk: record.totals.kk,
      totalWarga: record.totals.warga,
    },
    indicators,
  };
}
