// Fetcher modul Artikel (server-only: dipanggil dari Server Component / Server Action dengan token cookie).
import { cache } from "react";
import {
  adminArticleDeleteResponseSchema,
  adminArticleDetailResponseSchema,
  adminArticleListResponseSchema,
  publicArticleDetailResponseSchema,
  publicArticleListResponseSchema,
  publicArticleShareResponseSchema,
} from "@/lib/api/article-schemas";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  splitParagraphs,
  toAdminArticle,
  toPaginationMeta,
  toPublicArticle,
  toSummaryMeta,
} from "@/lib/article-service";
import type {
  AdminArticleFilters,
  AdminArticleList,
  ArticleRecordDetail,
  PublicArticleDetail,
  PublicArticleFilters,
  PublicArticleList,
} from "@/types/article";

const UPLOAD_TIMEOUT_MS = 60_000;

function toQuery({ perPage, ...rest }: AdminArticleFilters) {
  return { ...rest, per_page: perPage };
}

const publicPath = (slug: string) => `/v1/public/articles/${encodeURIComponent(slug)}`;

export async function fetchPublicArticles(
  filters: PublicArticleFilters = {},
): Promise<PublicArticleList> {
  const res = await apiFetch({
    path: "/v1/public/articles",
    query: toQuery(filters),
    schema: publicArticleListResponseSchema,
  });
  return {
    articles: res.data.articles.map(toPublicArticle),
    pagination: toPaginationMeta(res.meta.pagination),
    options: res.meta.options,
  };
}

/**
 * null = artikel tidak ada / belum terbit (404).
 * Tidak ada endpoint klik terpisah, jadi klik dihitung backend saat GET ini: harus no-store,
 * dan cache() menjamin metadata + halaman hanya memanggilnya sekali per kunjungan.
 */
export const fetchPublicArticleBySlug = cache(
  async (slug: string): Promise<PublicArticleDetail | null> => {
    try {
      const { data } = await apiFetch({
        path: publicPath(slug),
        schema: publicArticleDetailResponseSchema,
        noStore: true,
      });
      return { ...toPublicArticle(data), content: splitParagraphs(data.content) };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
);

export async function sharePublicArticle(slug: string): Promise<void> {
  await apiFetch({
    path: `${publicPath(slug)}/share`,
    method: "POST",
    schema: publicArticleShareResponseSchema,
  });
}

export async function fetchAdminArticles(
  filters: AdminArticleFilters,
  token: string,
): Promise<AdminArticleList> {
  const res = await apiFetch({
    path: "/v1/admin/articles",
    query: toQuery(filters),
    schema: adminArticleListResponseSchema,
    token,
  });
  return {
    articles: res.data.articles.map(toAdminArticle),
    summary: toSummaryMeta(res.meta.summary),
    pagination: toPaginationMeta(res.meta.pagination),
    options: res.meta.options,
  };
}

export async function fetchAdminArticleById(
  id: number,
  token: string,
): Promise<ArticleRecordDetail> {
  const { data } = await apiFetch({
    path: `/v1/admin/articles/${id}`,
    schema: adminArticleDetailResponseSchema,
    token,
  });
  return { ...toAdminArticle(data), content: splitParagraphs(data.content) };
}

export async function createAdminArticleApi(
  formData: FormData,
  token: string,
): Promise<ArticleRecordDetail> {
  const { data } = await apiFetch({
    path: "/v1/admin/articles",
    method: "POST",
    schema: adminArticleDetailResponseSchema,
    body: formData,
    token,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
  return { ...toAdminArticle(data), content: splitParagraphs(data.content) };
}

export async function updateAdminArticleApi(
  id: number,
  formData: FormData,
  token: string,
): Promise<ArticleRecordDetail> {
  // PHP tidak mengurai multipart pada PATCH, jadi pakai method spoofing Laravel.
  const body = new FormData();
  for (const [key, value] of formData) body.append(key, value);
  body.set("_method", "PATCH");
  const { data } = await apiFetch({
    path: `/v1/admin/articles/${id}`,
    method: "POST",
    schema: adminArticleDetailResponseSchema,
    body,
    token,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
  return { ...toAdminArticle(data), content: splitParagraphs(data.content) };
}

export async function deleteAdminArticleApi(id: number, token: string): Promise<void> {
  await apiFetch({
    path: `/v1/admin/articles/${id}`,
    method: "DELETE",
    schema: adminArticleDeleteResponseSchema,
    token,
  });
}
