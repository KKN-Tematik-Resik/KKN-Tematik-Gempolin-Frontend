import type { z } from "zod";

export const REPORT_TAG = "report";

export type ApiErrorKind = "http" | "timeout" | "network" | "invalid_response" | "config";

export class ApiError extends Error {
  kind: ApiErrorKind;
  status: number;
  fieldErrors: Record<string, string[]>;

  constructor(
    kind: ApiErrorKind,
    status: number,
    message: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiRequest<T> {
  path: string;
  schema: z.ZodType<T>;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: Record<string, unknown> | FormData;
  token?: string;
  /** GET publik yang tidak boleh di-cache (mis. dihitung per kunjungan). */
  noStore?: boolean;
  timeoutMs?: number;
}

interface ErrorBody {
  message?: unknown;
  errors?: unknown;
}

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function toFieldErrors(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string[]> = {};
  for (const [key, msgs] of Object.entries(value)) {
    if (Array.isArray(msgs)) out[key] = msgs.filter((m): m is string => typeof m === "string");
  }
  return out;
}

export async function apiFetch<T>(req: ApiRequest<T>): Promise<T> {
  const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!base) throw new ApiError("config", 0, "API_BASE_URL belum diatur");

  const url = new URL(base + req.path);
  for (const [key, value] of Object.entries(req.query ?? {})) {
    if (value === null || value === undefined || value === "") continue;
    url.searchParams.set(key, String(value));
  }

  const method = req.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (req.token) headers.Authorization = `Bearer ${req.token}`;

  let body: BodyInit | undefined;
  if (req.body instanceof FormData) {
    body = req.body;
  } else if (req.body) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(req.body);
  }

  // Data publik sama untuk semua pengunjung → aman di-cache; data ber-token selalu segar.
  const cacheOptions =
    method === "GET" && !req.token && !req.noStore
      ? { next: { revalidate: 300, tags: [REPORT_TAG] } }
      : { cache: "no-store" as const };

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(req.timeoutMs ?? 10_000),
      ...cacheOptions,
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    throw new ApiError(isTimeout ? "timeout" : "network", 0, "Gagal menghubungi server");
  }

  const json = await readJson(res);
  if (!res.ok) {
    const err = (json ?? {}) as ErrorBody;
    throw new ApiError(
      "http",
      res.status,
      typeof err.message === "string" ? err.message : "Permintaan gagal",
      toFieldErrors(err.errors),
    );
  }

  const parsed = req.schema.safeParse(json);
  if (!parsed.success) {
    console.error(`[api] respons tidak sesuai skema: ${req.path}`, parsed.error.issues);
    throw new ApiError("invalid_response", res.status, "Respons tidak sesuai skema");
  }
  return parsed.data;
}

const MESSAGES = {
  unreachable: "Server data sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
  401: "Sesi Anda telah berakhir. Silakan masuk kembali.",
  403: "Anda tidak memiliki akses ke halaman ini.",
  404: "Data yang dicari tidak ditemukan.",
  409: "Data sudah berubah. Muat ulang halaman lalu coba lagi.",
  422: "Data yang dikirim belum sesuai. Periksa kembali isian Anda.",
  429: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  generic: "Terjadi kendala pada sistem. Coba lagi beberapa saat lagi.",
} as const;

/** Satu-satunya katalog pesan galat untuk pengguna; teks dari backend tidak pernah diteruskan (NFR-22). */
export function getApiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return MESSAGES.generic;
  if (error.kind === "timeout" || error.kind === "network") return MESSAGES.unreachable;
  if (error.kind !== "http") return MESSAGES.generic;
  switch (error.status) {
    case 401:
    case 403:
    case 404:
    case 409:
    case 422:
    case 429:
      return MESSAGES[error.status];
    default:
      return MESSAGES.generic;
  }
}
