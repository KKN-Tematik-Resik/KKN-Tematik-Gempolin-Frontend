import { z } from "zod";

// Skema hanya mendeklarasikan field agregat yang dipakai UI. z.object membuang key lain,
// sehingga data pribadi (BR-01) dan payload yang tidak perlu tidak pernah sampai ke klien.

/** Berat dari backend berupa string desimal ("23357.935"). */
export const kgNumber = z
  .union([z.number(), z.string().trim().min(1)])
  .transform(Number)
  .pipe(z.number()); // zod v4: z.number() menolak NaN/Infinity

export function envelope<D extends z.ZodType, M extends z.ZodType>(data: D, meta: M) {
  return z.object({
    success: z.boolean(),
    message: z.string(),
    data: data.nullable(),
    meta,
  });
}

export const sourceMetaSchema = z.object({
  available: z.boolean(),
  dataset_type: z.string(),
  period_start: z.string().nullable(),
  period_end: z.string().nullable(),
  source_updated_at: z.string().nullable(),
  received_at: z.string().nullable(),
  published_at: z.string().nullable(),
  source_updated_at_known: z.boolean(),
  coverage: z.union([z.object({ status: z.string() }), z.string()]).optional(),
});

const unavailableSourceSchema = z.object({ available: z.boolean() });

export const regionSchema = z.object({
  level: z.enum(["kelurahan", "rw", "rt"]),
  label: z.string(),
  rw: z.string().optional(),
  rt: z.string().optional(),
});

export const INDICATOR_KEYS = [
  "houses_sorting",
  "houses_processing",
  "households_sorting",
  "households_processing",
  "residents_sorting",
  "residents_processing",
] as const;
export type IndicatorKey = (typeof INDICATOR_KEYS)[number];

export const indicatorValueSchema = z.object({
  numerator: z.number(),
  denominator: z.number(),
  percent: z.number().nullable(),
  available: z.boolean(),
});

const countsSchema = z.object({
  houses_total: z.number(),
  houses_sorting: z.number(),
  houses_processing: z.number(),
  households_total: z.number(),
  households_sorting: z.number(),
  households_processing: z.number(),
  residents_total: z.number(),
  residents_sorting: z.number(),
  residents_processing: z.number(),
});

const indicatorsSchema = z.object({
  houses_sorting: indicatorValueSchema,
  houses_processing: indicatorValueSchema,
  households_sorting: indicatorValueSchema,
  households_processing: indicatorValueSchema,
  residents_sorting: indicatorValueSchema,
  residents_processing: indicatorValueSchema,
});

export const participationRegionSchema = z.object({
  region: regionSchema,
  counts: countsSchema,
  indicators: indicatorsSchema,
  complete: z.boolean(),
  rt_count: z.number(),
  expected_rt_count: z.number(),
});

const gempolinCoreSchema = z.object({
  request_count: z.number(),
  processed_request_count: z.number(),
  verified_weight_kg: kgNumber,
  processed_weight_kg: kgNumber,
  missing_processed_request_count: z.number(),
});

export const compositionItemSchema = gempolinCoreSchema.extend({
  waste_type: z.string(),
  category: z.string(),
  verified_weight_percent: z.number().nullable(),
  processed_weight_percent: z.number().nullable(),
  request_percent: z.number().nullable(),
});

export const gempolinTotalsSchema = gempolinCoreSchema.extend({
  composition: z.array(compositionItemSchema).optional(),
});

const trendPointSchema = gempolinCoreSchema.extend({ period: z.string() });
const byRegionItemSchema = gempolinCoreSchema.extend({ region: regionSchema });

const sourceOnlyMeta = z.object({ source: sourceMetaSchema });

export const regionsResponseSchema = envelope(
  z.object({
    kelurahan: z.object({ label: z.string() }),
    rws: z.array(z.object({ rw: z.string(), label: z.string() })),
    rts: z.array(z.object({ rw: z.string(), rt: z.string(), label: z.string() })),
  }),
  z.unknown(),
);

export const summaryResponseSchema = envelope(
  z.object({
    demography_and_participation: z
      .object({ regions: z.array(participationRegionSchema) })
      .nullable(),
    gempolin: gempolinTotalsSchema.nullable(),
  }),
  z.object({
    sources: z.object({
      demography: sourceMetaSchema,
      gempolin: sourceMetaSchema,
      bank_sampah: unavailableSourceSchema,
      processing_by_method: unavailableSourceSchema.optional(),
    }),
  }),
);

export const demographyResponseSchema = envelope(
  z.object({ regions: z.array(participationRegionSchema) }),
  sourceOnlyMeta.extend({ period_filter_status: z.string().optional() }),
);

const positionSchema = z.array(z.number());
const mapFeatureSchema = z.object({
  type: z.literal("Feature"),
  properties: z.object({ region: z.object({ rw: z.string(), rt: z.string() }) }),
  geometry: z.discriminatedUnion("type", [
    z.object({ type: z.literal("Polygon"), coordinates: z.array(z.array(positionSchema)) }),
    z.object({
      type: z.literal("MultiPolygon"),
      coordinates: z.array(z.array(z.array(positionSchema))),
    }),
  ]),
});

export const mapGeoJsonSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(mapFeatureSchema),
});

export const mapResponseSchema = envelope(
  z.object({
    regions: z.array(participationRegionSchema),
    geojson: mapGeoJsonSchema.nullish(),
  }),
  sourceOnlyMeta.extend({ geometry_available: z.boolean().optional() }),
);

export const gempolinSummaryResponseSchema = envelope(gempolinTotalsSchema, sourceOnlyMeta);

export const gempolinTrendResponseSchema = envelope(
  z.object({ series: z.array(trendPointSchema), totals: gempolinTotalsSchema }),
  sourceOnlyMeta.extend({ grain: z.string().optional() }),
);

// Kontrak /daily belum mendefinisikan data & meta (any), jadi bentuk lain bukan galat.
// Isinya mentah: hanya boleh dibaca lewat dua skema di bawah (resolveDailySeries).
export const gempolinDailyResponseSchema = envelope(z.unknown(), z.unknown());

const absent = z.never().optional(); // baris per wilayah bukan total harian → tolak
const pageSchema = z.object({
  current_page: z.number().optional(),
  last_page: z.number().optional(),
  total: z.number().optional(),
});
export const gempolinDailySeriesDataSchema = z.object({
  series: z.array(
    trendPointSchema.extend({ period: z.iso.date(), rw: absent, rt: absent, region: absent }),
  ),
});
export const gempolinDailyPageMetaSchema = pageSchema.extend({ pagination: pageSchema.nullish() });

export const gempolinByRegionResponseSchema = envelope(
  z.object({ regions: z.array(byRegionItemSchema) }),
  sourceOnlyMeta.extend({ level: z.string().optional() }),
);

export const gempolinCompareResponseSchema = envelope(
  // Salah satu sisi bisa null bila datanya tidak tersedia.
  z.object({ main: gempolinTotalsSchema.nullable(), comparison: gempolinTotalsSchema.nullable() }),
  z.unknown(),
);

export const gempolinCompositionResponseSchema = envelope(
  z.object({
    total_verified_weight_kg: kgNumber,
    items: z.array(
      z.object({
        waste_type: z.string(),
        verified_weight_kg: kgNumber,
        percentage: z.number().nullable(),
      }),
    ),
  }),
  z.unknown(),
);

export const processingMethodItemSchema = z.object({
  method: z.string(),
  label: z.string(),
  request_count: z.number(),
  request_percent: z.number().nullable(),
});

export const gempolinProcessingMethodsResponseSchema = envelope(
  z.object({
    total_method_request_count: z.number(),
    unit: z.string(),
    methods: z.array(processingMethodItemSchema),
  }),
  sourceOnlyMeta,
);

export const gempolinOptionsResponseSchema = envelope(
  z.object({
    filters: z.object({
      waste_types: z.array(z.string()),
    }),
    capabilities: z.object({
      waste_type_filter: z.object({ available: z.boolean() }),
    }),
  }),
  z.unknown(),
);

export const freshnessResponseSchema = envelope(
  z.object({ sources: z.record(z.string(), sourceMetaSchema) }),
  z.unknown(),
);

export const bankSampahResponseSchema = envelope(z.unknown(), sourceOnlyMeta);

export const sourcesStatusResponseSchema = envelope(
  z.object({
    sources: z.array(
      z.object({
        code: z.string(),
        name: z.string(),
        integration_mode: z.string().optional(), // "pending" = sumber belum diintegrasikan
        active: sourceMetaSchema,
        latest_attempt: z
          .object({
            batch_id: z.number(),
            status: z.string(),
            received_at: z.string().nullable(),
            valid_rows: z.number(),
            flagged_rows: z.number(),
            rejected_rows: z.number(),
            performed_by_username: z.string().nullable(),
          })
          .nullable(),
      }),
    ),
  }),
  z.unknown(),
);

export type SourceMeta = z.infer<typeof sourceMetaSchema>;
export type ParticipationRegion = z.infer<typeof participationRegionSchema>;
export type GempolinTotals = z.infer<typeof gempolinTotalsSchema>;
export type MapGeoJson = z.infer<typeof mapGeoJsonSchema>;
export type RegionsResponse = z.infer<typeof regionsResponseSchema>;
export type SummaryResponse = z.infer<typeof summaryResponseSchema>;
export type DemographyResponse = z.infer<typeof demographyResponseSchema>;
export type MapResponse = z.infer<typeof mapResponseSchema>;
export type GempolinSummaryResponse = z.infer<typeof gempolinSummaryResponseSchema>;
export type GempolinTrendResponse = z.infer<typeof gempolinTrendResponseSchema>;
export type GempolinDailyResponse = z.infer<typeof gempolinDailyResponseSchema>;
export type GempolinByRegionResponse = z.infer<typeof gempolinByRegionResponseSchema>;
export type GempolinCompareResponse = z.infer<typeof gempolinCompareResponseSchema>;
export type GempolinCompositionResponse = z.infer<typeof gempolinCompositionResponseSchema>;
export type GempolinProcessingMethodsResponse = z.infer<typeof gempolinProcessingMethodsResponseSchema>;
export type GempolinOptionsResponse = z.infer<typeof gempolinOptionsResponseSchema>;
export type FreshnessResponse = z.infer<typeof freshnessResponseSchema>;
export type BankSampahResponse = z.infer<typeof bankSampahResponseSchema>;
export type SourcesStatusResponse = z.infer<typeof sourcesStatusResponseSchema>;
