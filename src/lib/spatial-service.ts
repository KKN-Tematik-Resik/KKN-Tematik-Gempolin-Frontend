// Data partisipasi & geometri peta P-02 dari API (/participation/map), diturunkan di klien tanpa fetch ulang.
import type { IndicatorKey, MapGeoJson, ParticipationRegion } from "@/lib/api/report-schemas";
import type {
  ParticipationIndicatorKey,
  RtFeatureProperties,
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

/** Kode API ("1"/"01") → kode peta lama ("RT 001") agar pencocokan fitur tidak berubah. */
export function toGeoCode(prefix: "RT" | "RW", code: string): string {
  return `${prefix} ${code.padStart(3, "0")}`;
}

export function toParticipationRecords(regions: ParticipationRegion[]): RtParticipationRecord[] {
  return regions.flatMap(({ region, indicators, counts }) =>
    region.level === "rt" && region.rt && region.rw
      ? [
          {
            rt: toGeoCode("RT", region.rt),
            rw: toGeoCode("RW", region.rw),
            indicators: Object.fromEntries(
              INDICATOR_KEYS.map((k) => {
                const { numerator, denominator } = indicators[INDICATOR_TO_API[k]];
                return [k, { numerator, denominator }];
              }),
            ) as RtParticipationRecord["indicators"],
            totals: { rumah: counts.houses_total, kk: counts.households_total, warga: counts.residents_total },
          },
        ]
      : [],
  );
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
    features: geojson.features.map((f, i) => ({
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
  records: RtParticipationRecord[],
  params: {
  indicator: ParticipationIndicatorKey;
  rw?: string;
  search?: string;
  classes?: number[];
  },
): SpatialSummaryItem[] {
  const { indicator, rw, search, classes } = params;

  return records.filter((record) => {
    // Filter RW
    if (rw && rw !== "all" && record.rw !== rw) {
      return false;
    }

    // Filter Pencarian RT
    if (search && search.trim() !== "") {
      const q = search.trim().toLowerCase();
      const matchRt = record.rt.toLowerCase().includes(q);
      const matchRw = record.rw.toLowerCase().includes(q);
      if (!matchRt && !matchRw) {
        return false;
      }
    }

    // Filter Kelas
    if (classes && classes.length > 0) {
      const ind = record.indicators[indicator];
      const rate = calculateParticipationRate(ind.numerator, ind.denominator);
      const pClass = getParticipationClass(rate);
      if (pClass !== null && !classes.includes(pClass)) {
        return false;
      }
    }

    return true;
  }).map((record) => {
    const ind = record.indicators[indicator];
    const percentage = calculateParticipationRate(ind.numerator, ind.denominator);
    const participationClass = getParticipationClass(percentage);
    const statusLabel = getParticipationClassName(participationClass);

    return {
      rt: record.rt,
      rw: record.rw,
      indicatorKey: indicator,
      numerator: ind.numerator,
      denominator: ind.denominator,
      percentage,
      participationClass,
      statusLabel,
    };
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
  records: RtParticipationRecord[],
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
    const ind = record.indicators[meta.key];
    const percentage = calculateParticipationRate(ind.numerator, ind.denominator);
    const participationClass = getParticipationClass(percentage);
    const statusLabel = getParticipationClassName(participationClass);

    return {
      key: meta.key,
      label: meta.label,
      objectType: meta.objectType,
      activity: meta.activity,
      numerator: ind.numerator,
      denominator: ind.denominator,
      percentage,
      participationClass,
      statusLabel,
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

