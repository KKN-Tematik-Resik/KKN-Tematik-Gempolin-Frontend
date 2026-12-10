import { mockArticlesData } from "@/data/mock/articles-data";
import type {
  ArticleCategory,
  ArticleFormValues,
  ArticleRecord,
  PublicArticleDetail,
  PublicArticleSummary,
} from "@/types/article";

function toPublicSummary(article: ArticleRecord): PublicArticleSummary {
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    coverImage: article.coverImage,
    category: article.category,
    location: article.location,
    publishedAtWib: article.publishedAtWib,
  };
}

function toPublicDetail(article: ArticleRecord): PublicArticleDetail {
  return {
    ...toPublicSummary(article),
    content: article.content,
    galleryImages: article.galleryImages ?? [],
  };
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "aktivitas";
}

function buildUniqueSlug(title: string): string {
  const base = slugifyTitle(title);
  const existing = new Set(mockArticlesData.map((item) => item.slug));
  if (!existing.has(base)) return base;

  let suffix = 2;
  while (existing.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

function formatCurrentWibLabel(): string {
  const now = new Date();
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(now);
  return `${datePart}, ${timePart} WIB`;
}

// Daftar aktivitas publik (FS-10: hanya status terbit & tanpa clickCount)
export function getPublishedPublicArticles(): PublicArticleSummary[] {
  return mockArticlesData
    .filter((item) => item.status === "published")
    .map(toPublicSummary);
}

// Detail aktivitas publik (UC-27 Alternatif: null jika dihapus/tidak ditemukan)
export function getPublishedPublicArticleBySlug(
  slug: string,
): PublicArticleDetail | null {
  const found = mockArticlesData.find(
    (item) => item.slug === slug && item.status === "published",
  );
  return found ? toPublicDetail(found) : null;
}

export function getPublicArticleCategories(): ArticleCategory[] {
  const categories = new Set<ArticleCategory>();
  for (const item of mockArticlesData) {
    if (item.status === "published") {
      categories.add(item.category);
    }
  }
  return Array.from(categories);
}

// Hitung klik tanpa mengidentifikasi pengunjung (BR-14) dan hanya untuk konten aktif (UC-27)
export function recordAnonymousArticleClick(slug: string): {
  recorded: boolean;
} {
  const target = mockArticlesData.find(
    (item) => item.slug === slug && item.status === "published",
  );
  if (!target) {
    return { recorded: false };
  }
  target.clickCount += 1;
  return { recorded: true };
}

// Hitung jumlah dibagikan tanpa mengidentifikasi pengunjung (BR-14) saat aksi bagikan di publik (UC-28)
export function recordAnonymousArticleShare(slug: string): {
  recorded: boolean;
} {
  const target = mockArticlesData.find(
    (item) => item.slug === slug && item.status === "published",
  );
  if (!target) {
    return { recorded: false };
  }
  target.shareCount += 1;
  return { recorded: true };
}

// --- Layanan Internal Admin Kelurahan (FS-10: UC-23 s.d. UC-26) ---

export function getAdminArticles(): ArticleRecord[] {
  return mockArticlesData
    .filter((item) => item.status === "published")
    .map((item) => ({
      ...item,
      content: [...item.content],
      galleryImages: [...(item.galleryImages ?? [])],
    }));
}

export function createAdminArticle(values: ArticleFormValues): ArticleRecord {
  const created: ArticleRecord = {
    id: `art-${Date.now().toString(36)}`,
    slug: buildUniqueSlug(values.title),
    title: values.title.trim(),
    subtitle: values.subtitle.trim(),
    excerpt: values.excerpt.trim(),
    content: values.content.filter((p) => p.trim().length > 0),
    coverImage: values.coverImage.trim(),
    galleryImages: values.galleryImages.filter((img) => img.trim().length > 0),
    category: values.category,
    location: values.location.trim(),
    publishedAtWib: formatCurrentWibLabel(),
    status: "published",
    clickCount: 0,
    shareCount: 0,
  };
  mockArticlesData.unshift(created);
  return created;
}

export function updateAdminArticle(
  id: string,
  values: ArticleFormValues,
): ArticleRecord | null {
  const target = mockArticlesData.find(
    (item) => item.id === id && item.status === "published",
  );
  if (!target) return null;

  target.title = values.title.trim();
  target.subtitle = values.subtitle.trim();
  target.excerpt = values.excerpt.trim();
  target.content = values.content.filter((p) => p.trim().length > 0);
  target.coverImage = values.coverImage.trim();
  target.galleryImages = values.galleryImages.filter(
    (img) => img.trim().length > 0,
  );
  target.category = values.category;
  target.location = values.location.trim();

  return {
    ...target,
    content: [...target.content],
    galleryImages: [...(target.galleryImages ?? [])],
  };
}

export function deleteAdminArticle(id: string): boolean {
  const target = mockArticlesData.find(
    (item) => item.id === id && item.status === "published",
  );
  if (!target) return false;
  target.status = "deleted";
  return true;
}
