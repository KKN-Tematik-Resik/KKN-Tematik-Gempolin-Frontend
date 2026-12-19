import {
  INDICATOR_KEYS,
  indicatorValueSchema,
  mapResponseSchema,
  participationRegionSchema,
} from "@/lib/api/report-schemas";
import { z } from "zod";

// Simpan hanya metadata agregat yang dibutuhkan peta. Label bebas tidak diteruskan.
const mapRegion = participationRegionSchema.extend({
  selected_indicator: indicatorValueSchema.nullish(),
  classification: z.object({ code: z.string(), available: z.boolean().optional() }).nullish(),
});

export const publicMapSchema = mapResponseSchema.extend({
  data: mapResponseSchema.shape.data
    .unwrap()
    .extend({ regions: z.array(mapRegion) })
    .nullable(),
  meta: mapResponseSchema.shape.meta.extend({
    selected_indicator: z.enum(INDICATOR_KEYS).nullish(),
    classification_status: z.string().nullish(),
    stats_available: z.boolean().optional(),
    map_status: z.string().nullish(),
  }),
});

export type MapRegion = z.infer<typeof mapRegion>;
export type MapMeta = z.infer<typeof publicMapSchema>["meta"];
