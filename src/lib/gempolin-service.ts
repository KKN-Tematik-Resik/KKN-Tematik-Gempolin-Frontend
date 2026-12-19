// Respons API Gempolin (admin) → GempolinDataset untuk A-03. Murni, diuji dengan fixture.
import { z } from "zod";
import type {
  GempolinByRegionResponse,
  GempolinCompareResponse,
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
};

const totals = (t: ApiTotals): GempolinTotals => ({
  requestCount: t.request_count,
  processedRequestCount: t.processed_request_count,
  verifiedKg: t.verified_weight_kg,
  processedKg: t.processed_weight_kg,
  missingProcessedCount: t.missing_processed_request_count,
});

// Beberapa waste_type bisa satu kategori → satu baris per jenis; dibulatkan hanya setelah dijumlah.
function composition(items: NonNullable<ApiTotals["composition"]>): GempolinKomposisiSummary[] {
  const byJenis = new Map<JenisSampah, { label: string; kg: number }>();
  for (const c of items) {
    const { jenis, label } = JENIS[c.category] ?? { jenis: "residu" as const, label: "Residu" };
    byJenis.set(jenis, { label, kg: (byJenis.get(jenis)?.kg ?? 0) + c.processed_weight_kg });
  }
  const totalKg = items.reduce((sum, c) => sum + c.processed_weight_kg, 0);
  return Array.from(byJenis, ([jenis, { label, kg }]) => ({
    jenis,
    label,
    totalTerolah: Number(kg.toFixed(6)), // hanya membuang derau float
    persentase: totalKg > 0 ? Number(((kg / totalKg) * 100).toFixed(2)) : null, // BR-07
  }));
}

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });

export interface GempolinInput {
  summary: GempolinSummaryResponse;
  monthly: GempolinTrendResponse;
  daily: GempolinTrendResponse;
  byRegion: GempolinByRegionResponse;
  compare: GempolinCompareResponse | null;
  options?: GempolinOptionsResponse | null;
}

export function buildGempolinDataset(
  { summary, monthly, daily, byRegion, compare, options }: GempolinInput,
  periode: string | null,
  bandingkan: string | null,
  jenis: string | null = null,
): GempolinDataset {
  const empty: ApiTotals = {
    request_count: 0,
    processed_request_count: 0,
    verified_weight_kg: 0,
    processed_weight_kg: 0,
    missing_processed_request_count: 0,
  };
  const sum = summary.data ?? empty;
  const { period_start: start, period_end: end } = summary.meta.source;
  const opt = options?.data;
  // Tren terfilter jenis bisa tidak memuat bulan terpilih; tetap tawarkan agar dropdown sesuai laporan.
  const months = new Set((monthly.data?.series ?? []).map((p) => p.period));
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
    totals: totals(sum),
    monthly: (monthly.data?.series ?? []).map((p) => ({
      periode: p.period,
      label: formatPeriodeLabel(p.period),
      singkatan: shortMonth.format(new Date(`${p.period}-15T00:00:00Z`)),
      totalRequest: p.request_count,
      totalTerolah: p.processed_weight_kg,
      totalVerifikasi: p.verified_weight_kg,
    })),
    daily: (daily.data?.series ?? []).map((p) => ({
      tanggal: p.period,
      requestCount: p.request_count,
      beratTerolah: p.processed_weight_kg,
      beratVerifikasi: p.verified_weight_kg,
    })),
    perRt: (byRegion.data?.regions ?? []).flatMap(({ region, ...t }) =>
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
    composition: composition(sum.composition ?? []),
    comparison:
      compare?.data && bandingkan
        ? { bandingkan, main: totals(compare.data.main), other: totals(compare.data.comparison) }
        : null,
  };
}
