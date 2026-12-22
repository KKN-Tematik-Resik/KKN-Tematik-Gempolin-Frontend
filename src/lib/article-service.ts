// Pemetaan murni modul Artikel: DTO API → tipe UI, dan isian form → multipart. Aman diimpor dari klien.
import type {
  AdminArticleDto,
  ArticlePaginationDto,
  ArticleSummaryDto,
  PublicArticleDto,
} from "@/lib/api/article-schemas";
import type {
  ArticleFormValues,
  ArticlePaginationMeta,
  ArticleRecord,
  ArticleSummaryMeta,
  PublicArticleSummary,
} from "@/types/article";
import { formatWibTimestamp } from "@/utils/formatters";

export function toPublicArticle(dto: PublicArticleDto): PublicArticleSummary {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    subtitle: dto.subtitle,
    excerpt: dto.excerpt,
    category: dto.category,
    location: dto.location,
    authorName: dto.author_name,
    coverImageUrl: dto.cover_image_url || null,
    galleryImages: dto.gallery_images,
    publishedAt: dto.published_at,
    publishedAtWib: formatWibTimestamp(dto.published_at),
  };
}

export function toAdminArticle(dto: AdminArticleDto): ArticleRecord {
  return {
    ...toPublicArticle(dto),
    status: dto.status,
    clicksCount: dto.clicks_count,
    sharesCount: dto.shares_count,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

/** API menyimpan isi sebagai satu string; UI menampilkannya per paragraf. */
export function splitParagraphs(content: string): string[] {
  return content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function toPaginationMeta(dto: ArticlePaginationDto): ArticlePaginationMeta {
  return {
    currentPage: dto.current_page,
    lastPage: dto.last_page,
    perPage: dto.per_page,
    total: dto.total,
    from: dto.from,
    to: dto.to,
  };
}

export function toSummaryMeta(dto: ArticleSummaryDto): ArticleSummaryMeta {
  return {
    totalArticles: dto.total_articles,
    totalClicks: dto.total_clicks,
    totalPublished: dto.total_published,
    totalDraft: dto.total_draft,
    totalShares: dto.total_shares,
  };
}

type RequestFields = Record<string, string | File | File[] | undefined>;

/** Objek permintaan (kunci API) → FormData; `undefined` tidak dikirim. */
export function toRequestFormData(request: RequestFields): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(request)) {
    // Laravel membaca array multipart dari kurung siku.
    if (Array.isArray(value)) value.forEach((file) => body.append(`${key}[]`, file));
    else if (value !== undefined) body.set(key, value);
  }
  return body;
}

/** Isian form (camelCase) → FormData sesuai StoreArticleRequest / UpdateArticleRequest. */
export function buildArticleFormData(values: ArticleFormValues): FormData {
  return toRequestFormData({
    title: values.title,
    subtitle: values.subtitle,
    excerpt: values.excerpt,
    category: values.category,
    location: values.location,
    author_name: values.authorName,
    content: values.content,
    status: values.status,
    published_at: values.publishedAt,
    cover_image: values.coverImage,
    gallery_images: values.galleryImages,
  });
}

/** Kebalikan toRequestFormData: bentuk objek untuk divalidasi skema permintaan di Server Action. */
export function readArticleFormData(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of form) {
    if (key !== "gallery_images[]") out[key] = value;
  }
  const gallery = form.getAll("gallery_images[]");
  if (gallery.length > 0) out.gallery_images = gallery;
  return out;
}
