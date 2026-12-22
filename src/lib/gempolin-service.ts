// Respons API Gempolin (admin) → GempolinDataset untuk A-03. Murni, diuji dengan fixture.
import { z } from "zod";
import {
  gempolinDailyPageMetaSchema,
  gempolinDailySeriesDataSchema,
} from "@/lib/api/report-schemas";
import type {
  GempolinByRegionResponse,
  GempolinCompareResponse,
  GempolinCompositionResponse,
  GempolinDailyResponse,
  GempolinOptionsResponse,
  GempolinSummaryResponse,
  GempolinTotals as ApiTotals,
  GempolinTrendResponse,
} from "@/lib/api/report-schemas";
import type {
  GempolinDataset,
  GempolinKomposisiSummary,
  GempolinTotals,
  JenisSampah,
} from "@/types/gempolin";
import { formatPeriodeLabel, formatWibDate } from "@/utils/formatters";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).nullable().catch(null);
const wasteTypeParam = z
  .string()
  .trim()
  .min(1)
  .transform((v) => (v === "all" ? null : v))
  .nullable()
  .catch(null);
const paramsSchema = z.object({ periode: month, bandingkan: month, jenis: wasteTypeParam });

export function parseGempolinParams(
  sp: Record<string, string | string[] | undefined>,
): { periode: string | null; bandingkan: string | null; jenis: string | null } {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const p = paramsSchema.parse({
    periode: first(sp.periode),
    bandingkan: first(sp.bandingkan),
    jenis: first(sp.jenis),
  });
  return {
    periode: p.periode,
    bandingkan: p.periode && p.bandingkan !== p.periode ? p.bandingkan : null,
    jenis: p.jenis,
  };
}

/** `jenis` dari URL hanya dipakai bila ditawarkan backend; selain itu null = semua jenis. */
export function resolveWasteType(
  jenis: string | null,
  { data }: GempolinOptionsResponse,
): string | null {
  return jenis &&
    data?.capabilities.waste_type_filter.available &&
    data.filters.waste_types.includes(jenis)
    ? jenis
    : null;
}

/** Rentang tanggal satu bulan "YYYY-MM" → { from, to }. */
export function monthRange(ym: string): { from: string; to: string } {
  const [y, m] = ym.split("-").map(Number);
  return { from: `${ym}-01`, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
}

const JENIS: Record<string, { jenis: JenisSampah; label: string }> = {
  organik: { jenis: "organik", label: "Organik" },
  non_organik: { jenis: "anorganik", label: "Anorganik" },
  anorganik: { jenis: "anorganik", label: "Anorganik" },
};

/** Kategori backend → jenis; `non_organik` dan `anorganik` sama. Tak dikenal → null (bukan "Residu", BR-03). */
export function wasteCategory(category: string): { jenis: JenisSampah; label: string } | null {
  return JENIS[category] ?? null;
}

const totals = (t: ApiTotals): GempolinTotals => ({
  requestCount: t.request_count,
  processedRequestCount: t.processed_request_count,
  verifiedKg: t.verified_weight_kg,
  processedKg: t.processed_weight_kg,
  missingProcessedCount: t.missing_processed_request_count,
});

interface CompositionRow {
  category: string;
  kg: number;
  percent: number | null;
}

// Beberapa waste_type bisa satu kategori → satu baris per jenis; dibulatkan hanya setelah dijumlah.
function composition(items: CompositionRow[], basis: string): GempolinKomposisiSummary[] {
  const byJenis = new Map<JenisSampah, { label: string; kg: number; known: boolean }>();
  for (const c of items) {
    const { jenis, label } = wasteCategory(c.category) ?? { jenis: "lainnya" as const, label: "Lainnya" };
    const prev = byJenis.get(jenis);
    byJenis.set(jenis, {
      label,
      kg: (prev?.kg ?? 0) + c.kg,
      known: (prev?.known ?? true) && c.percent !== null,
    });
  }
  const totalKg = items.reduce((sum, c) => sum + c.kg, 0);
  return Array.from(byJenis, ([jenis, { label, kg, known }]) => ({
    jenis,
    label: `${label} (${basis})`,
    totalTerolah: Number(kg.toFixed(6)), // hanya membuang derau float
    persentase: known && totalKg > 0 ? Number(((kg / totalKg) * 100).toFixed(2)) : null, // BR-07
  }));
}

/** /composition (berat verifikasi) diutamakan; tanpa data → summary.composition (berat terolah). */
function resolveComposition(
  res: GempolinCompositionResponse | null | undefined,
  summaryItems: NonNullable<ApiTotals["composition"]>,
  wasteType: string | null,
): GempolinKomposisiSummary[] {
  // Kontrak /composition tidak mencantumkan waste_type di meta.filters → saring lagi di sini.
  const items = (res?.data?.items ?? []).filter((c) => !wasteType || c.waste_type === wasteType);
  if (items.length === 0) {
    return composition(
      summaryItems.map((c) => ({
        category: c.category,
        kg: c.processed_weight_kg,
        percent: c.processed_weight_percent,
      })),
      "berat terolah",
    );
  }
  // /composition tidak mengirim kategori; ambil dari summary, lalu dari nama jenisnya.
  const categories = new Map(summaryItems.map((c) => [c.waste_type, c.category]));
  return composition(
    items.map((c) => ({
      category:
        categories.get(c.waste_type) ?? c.waste_type.trim().toLowerCase().replace(/[\s-]+/g, "_"),
      kg: c.verified_weight_kg,
      percent: c.percentage,
    })),
    "berat verifikasi",
  );
}

/** /daily dipakai hanya bila satu halaman penuh, satu baris per tanggal, dan tanggalnya persis sama dengan tren. */
function resolveDailySeries(
  report: GempolinDailyResponse | null | undefined,
  trend: GempolinTrendResponse,
) {
  const trendSeries = trend.data?.series ?? [];
  const data = gempolinDailySeriesDataSchema.safeParse(report?.data);
  const meta = gempolinDailyPageMetaSchema.safeParse(report?.meta);
  if (!data.success || !meta.success) return trendSeries;

  const { series } = data.data;
  const dates = new Set(series.map((p) => p.period));
  const partial = [meta.data, meta.data.pagination].some(
    (page) =>
      (page?.last_page ?? 1) > 1 ||
      (page?.current_page ?? 1) > 1 ||
      (page?.total ?? 0) > series.length,
  );
  const usable =
    !partial &&
    dates.size === series.length &&
    series.length === trendSeries.length &&
    trendSeries.every((p) => dates.has(p.period));
  return usable ? series : trendSeries;
}

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });

export interface GempolinInput {
  summary: GempolinSummaryResponse;
  monthly: GempolinTrendResponse;
  daily: GempolinTrendResponse;
  dailyReport?: GempolinDailyResponse | null;
  byRegion: GempolinByRegionResponse;
  compare: GempolinCompareResponse | null;
  composition?: GempolinCompositionResponse | null;
  options?: GempolinOptionsResponse | null;
}

export function buildGempolinDataset(
  {
    summary,
    monthly,
    daily,
    dailyReport,
    byRegion,
    compare,
    composition: compositionRes,
    options,
  }: GempolinInput,
  periode: string | null,
  bandingkan: string | null,
  jenis: string | null = null,
): GempolinDataset {
  // BR-07: data null atau sumber tidak tersedia → null/kosong; nol dari API tetap 0 kg.
  const ok = <T,>(r: { data: T | null; meta: { source: { available: boolean } } }) =>
    r.meta.source.available ? r.data : null;
  const sum = ok(summary);
  const monthlySeries = ok(monthly)?.series ?? [];
  const { period_start: start, period_end: end } = summary.meta.source;
  const opt = options?.data;
  // Tren terfilter jenis bisa tidak memuat bulan terpilih; tetap tawarkan agar dropdown sesuai laporan.
  const months = new Set(monthlySeries.map((p) => p.period));
  if (periode) months.add(periode);
  if (bandingkan) months.add(bandingkan);

  return {
    periode,
    bandingkan,
    periodeLabel: periode
      ? formatPeriodeLabel(periode)
      : start && end
        ? `Seluruh periode (${formatWibDate(start)} – ${formatWibDate(end)})`
        : "Seluruh periode",
    monthOptions: [...months].sort().map((m) => ({ periode: m, label: formatPeriodeLabel(m) })),
    jenisSampah: jenis,
    wasteTypeOptions: opt?.filters.waste_types ?? [],
    wasteTypeFilterAvailable: opt?.capabilities.waste_type_filter.available ?? false,
    totals: sum ? totals(sum) : null,
    monthly: monthlySeries.map((p) => ({
      periode: p.period,
      label: formatPeriodeLabel(p.period),
      singkatan: shortMonth.format(new Date(`${p.period}-15T00:00:00Z`)),
      totalRequest: p.request_count,
      totalTerolah: p.processed_weight_kg,
      totalVerifikasi: p.verified_weight_kg,
    })),
    daily: (daily.meta.source.available ? resolveDailySeries(dailyReport, daily) : []).map((p) => ({
      tanggal: p.period,
      requestCount: p.request_count,
      beratTerolah: p.processed_weight_kg,
      beratVerifikasi: p.verified_weight_kg,
    })),
    perRt: (ok(byRegion)?.regions ?? []).flatMap(({ region, ...t }) =>
      region.rw && region.rt
        ? [
            {
              rwId: `rw-${region.rw}`,
              rwNama: `RW ${region.rw}`,
              rtId: `rw-${region.rw}-rt-${region.rt}`,
              rtNama: `RT ${region.rt}`,
              totalRequest: t.request_count,
              totalTerolah: t.processed_weight_kg,
              totalVerifikasi: t.verified_weight_kg,
              organikKg: null,
              anorganikKg: null,
              residuKg: null,
            },
          ]
        : [],
    ),
    composition: sum ? resolveComposition(compositionRes, sum.composition ?? [], jenis) : [],
    comparison:
      compare?.data?.main && compare.data.comparison && bandingkan
        ? { bandingkan, main: totals(compare.data.main), other: totals(compare.data.comparison) }
        : null,
  };
}
