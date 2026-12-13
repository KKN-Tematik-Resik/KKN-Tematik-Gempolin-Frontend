"use server";

import { updateTag } from "next/cache";
import { ApiError, apiFetch, getApiErrorMessage, REPORT_TAG } from "@/lib/api/client";
import { toActionError, type ActionResult } from "@/lib/api/action-result";
import { getToken } from "@/lib/auth/session";
import {
  COVERAGE_CONFLICT_MESSAGE,
  importBatchResponseSchema,
  importConfirmSchema,
  importUploadSchema,
  type ImportBatch,
} from "@/lib/import/schemas";

const SESSION_EXPIRED = getApiErrorMessage(new ApiError("http", 401, ""));

// Setiap action memeriksa token sendiri: Server Action bisa dipanggil langsung tanpa melewati layout.
async function withToken<T>(run: (token: string) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const token = await getToken();
  if (!token) return { ok: false, message: SESSION_EXPIRED };
  try {
    return await run(token);
  } catch (error) {
    return toActionError(error);
  }
}

export async function stageImport(formData: FormData): Promise<ActionResult<ImportBatch>> {
  const parsed = importUploadSchema.safeParse({
    dataset_type: formData.get("dataset_type"),
    file: formData.get("file"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  return withToken(async (token) => {
    const body = new FormData();
    body.set("dataset_type", parsed.data.dataset_type);
    body.set("file", parsed.data.file);
    const res = await apiFetch({
      path: "/v1/admin/imports",
      method: "POST",
      schema: importBatchResponseSchema,
      body,
      token,
      timeoutMs: 60_000,
    });
    return { ok: true, message: "Berkas selesai diperiksa.", data: res.data };
  });
}

export async function getImportBatch(batchId: number): Promise<ActionResult<ImportBatch>> {
  if (!Number.isInteger(batchId) || batchId <= 0) return { ok: false, message: "Data yang dicari tidak ditemukan." };
  return withToken(async (token) => {
    const res = await apiFetch({ path: `/v1/admin/imports/${batchId}`, schema: importBatchResponseSchema, token });
    return { ok: true, message: "", data: res.data };
  });
}

export async function confirmImport(batchId: number, values: unknown): Promise<ActionResult<ImportBatch>> {
  const parsed = importConfirmSchema.safeParse(values);
  if (!Number.isInteger(batchId) || batchId <= 0 || !parsed.success) {
    return { ok: false, message: "Data yang dikirim belum sesuai. Periksa kembali isian Anda." };
  }

  return withToken(async (token) => {
    try {
      const res = await apiFetch({
        path: `/v1/admin/imports/${batchId}/confirm`,
        method: "POST",
        schema: importBatchResponseSchema,
        body: parsed.data,
        token,
        timeoutMs: 60_000,
      });
      updateTag(REPORT_TAG); // cache laporan publik langsung basi, tanpa menunggu 5 menit
      return { ok: true, message: "Data berhasil diterbitkan.", data: res.data };
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return { ok: false, code: "coverage_conflict", message: COVERAGE_CONFLICT_MESSAGE };
      }
      throw error;
    }
  });
}
