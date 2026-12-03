import { mockArticlesData } from "@/data/mock/articles-data";
import type {
  ArticleCategory,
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

// Daftar artikel publik (FS-10: hanya artikel terbit & tanpa clickCount)
export function getPublishedPublicArticles(): PublicArticleSummary[] {
  return mockArticlesData
    .filter((item) => item.status === "published")
    .map(toPublicSummary);
}

// Detail artikel publik (UC-27 Alternatif: mengembalikan null jika dihapus/tidak ditemukan)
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

// Hitung klik tanpa mengidentifikasi pengunjung (BR-14) dan hanya untuk artikel aktif (UC-27)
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
