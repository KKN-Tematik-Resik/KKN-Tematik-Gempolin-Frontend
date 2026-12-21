"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { toActionError, type ActionResult } from "@/lib/api/action-result";
import {
  ARTICLE_FIELD_MESSAGES,
  articleStoreRequestSchema,
  articleUpdateRequestSchema,
} from "@/lib/api/article-schemas";
import { ApiError, getApiErrorMessage, REPORT_TAG } from "@/lib/api/client";
import {
  createAdminArticleApi,
  deleteAdminArticleApi,
  fetchAdminArticleById,
  updateAdminArticleApi,
} from "@/lib/article-api";
import { readArticleFormData, toRequestFormData } from "@/lib/article-service";
import { getToken } from "@/lib/auth/session";
import type { ArticleRecordDetail } from "@/types/article";

const SESSION_EXPIRED_PATH = "/login?expired=1";
const INVALID_INPUT = getApiErrorMessage(new ApiError("http", 422, ""));

const validId = (id: number) => Number.isInteger(id) && id > 0;

// Server Action bisa dipanggil langsung, jadi setiap action memvalidasi ulang input dan memeriksa token.
async function withToken<T>(run: (token: string) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const token = await getToken();
  if (!token) redirect(SESSION_EXPIRED_PATH);
  try {
    return await run(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toActionError(error, ARTICLE_FIELD_MESSAGES);
  }
}

export async function getArticleDetail(id: number): Promise<ActionResult<ArticleRecordDetail>> {
  if (!validId(id)) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => ({
    ok: true,
    message: "",
    data: await fetchAdminArticleById(id, token),
  }));
}

export async function createArticle(formData: FormData): Promise<ActionResult> {
  const parsed = articleStoreRequestSchema.safeParse(readArticleFormData(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  return withToken(async (token) => {
    await createAdminArticleApi(toRequestFormData(parsed.data), token);
    updateTag(REPORT_TAG); // daftar publik ter-cache langsung basi
    return { ok: true, message: "Aktivitas berhasil ditambahkan.", data: undefined };
  });
}

export async function updateArticle(id: number, formData: FormData): Promise<ActionResult> {
  if (!validId(id)) return { ok: false, message: INVALID_INPUT };
  const parsed = articleUpdateRequestSchema.safeParse(readArticleFormData(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  return withToken(async (token) => {
    await updateAdminArticleApi(id, toRequestFormData(parsed.data), token);
    updateTag(REPORT_TAG);
    return { ok: true, message: "Aktivitas berhasil diperbarui.", data: undefined };
  });
}

export async function deleteArticle(id: number): Promise<ActionResult> {
  if (!validId(id)) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    await deleteAdminArticleApi(id, token);
    updateTag(REPORT_TAG);
    return { ok: true, message: "Aktivitas berhasil dihapus.", data: undefined };
  });
}
