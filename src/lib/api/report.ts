import type { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  bankSampahResponseSchema,
  demographyResponseSchema,
  freshnessResponseSchema,
  gempolinByRegionResponseSchema,
  gempolinCompareResponseSchema,
  gempolinCompositionResponseSchema,
  gempolinDailyResponseSchema,
  gempolinProcessingMethodsResponseSchema,
  gempolinOptionsResponseSchema,
  gempolinSummaryResponseSchema,
  gempolinTrendResponseSchema,
  mapResponseSchema,
  regionsResponseSchema,
  sourcesStatusResponseSchema,
  summaryResponseSchema,
  type IndicatorKey,
} from "@/lib/api/report-schemas";

export interface ReportQuery {
  rw?: string;
  rt?: string;
  from?: string;
  to?: string;
  grain?: "daily" | "weekly" | "monthly";
  level?: "kelurahan" | "rw" | "rt";
  indicator?: IndicatorKey;
  waste_type?: string;
  limit?: number;
  sort?:
    | "processed_weight_desc"
    | "processed_weight_asc"
    | "verified_weight_desc"
    | "verified_weight_asc"
    | "region_asc";
  compare_rw?: string;
  compare_rt?: string;
  compare_from?: string;
  compare_to?: string;
  compare_waste_type?: string;
  search?: string;
  class?: string;
}

function toQuery(q: ReportQuery): Record<string, string | number | undefined> {
  const { rw, rt, waste_type, compare_waste_type, ...rest } = q;
  return {
    ...rest,
    rw: rw === "all" ? undefined : rw,
    rt: rt === "all" ? undefined : rt,
    waste_type: waste_type === "all" ? undefined : waste_type,
    compare_waste_type: compare_waste_type === "all" ? undefined : compare_waste_type,
  };
}

// Token ada → endpoint admin; tanpa token → endpoint publik (ter-cache di apiFetch).
function report<T>(path: string, schema: z.ZodType<T>, q: ReportQuery = {}, token?: string) {
  return apiFetch({
    path: `/v1/${token ? "admin" : "public"}${path}`,
    schema,
    query: toQuery(q),
    token,
  });
}

export const getRegions = () =>
  apiFetch({ path: "/v1/public/regions", schema: regionsResponseSchema });
export const getSummary = (q: ReportQuery, token?: string) =>
  report("/summary", summaryResponseSchema, q, token);
export const getDemographyParticipation = (q: ReportQuery, token?: string) =>
  report("/demography/participation", demographyResponseSchema, q, token);
export const getParticipationMap = (q: ReportQuery, token?: string) =>
  report("/participation/map", mapResponseSchema, q, token);
export const getGempolinSummary = (q: ReportQuery, token?: string) =>
  report("/gempolin/summary", gempolinSummaryResponseSchema, q, token);
export const getGempolinTrend = (q: ReportQuery, token?: string) =>
  report("/gempolin/trend", gempolinTrendResponseSchema, q, token);
export const getGempolinByRegion = (q: ReportQuery, token?: string) =>
  report("/gempolin/by-region", gempolinByRegionResponseSchema, q, token);
export const getGempolinProcessingMethods = (q: ReportQuery, token?: string) =>
  report("/gempolin/processing-methods", gempolinProcessingMethodsResponseSchema, q, token);
export const getDataFreshness = (token?: string) =>
  report("/data-freshness", freshnessResponseSchema, {}, token);
export const getBankSampahSummary = (token?: string) =>
  report("/bank-sampah/summary", bankSampahResponseSchema, {}, token);
export const getGempolinCompare = (q: ReportQuery, token: string) =>
  report("/gempolin/compare", gempolinCompareResponseSchema, q, token);
export const getGempolinDaily = (q: ReportQuery, token: string) =>
  report("/gempolin/daily", gempolinDailyResponseSchema, q, token);
export const getGempolinComposition = (q: ReportQuery, token: string) =>
  report("/gempolin/composition", gempolinCompositionResponseSchema, q, token);
export const getGempolinOptions = (token: string) =>
  report("/gempolin/options", gempolinOptionsResponseSchema, {}, token);
export const getSourcesStatus = (token: string) =>
  report("/sources/status", sourcesStatusResponseSchema, {}, token);

/** 422 = filter tidak dikenali backend → tampilkan state kosong, bukan halaman galat. */
export async function nullOn422<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) return null;
    throw error;
  }
}
