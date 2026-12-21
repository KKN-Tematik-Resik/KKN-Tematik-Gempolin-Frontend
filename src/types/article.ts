// TypeScript Strict Types untuk FS-10: Manajemen Aktivitas / Artikel
// Mematuhi Zero any policy, BR-01 (privasi), dan BR-14 (klik anonim)

export type ArticleStatus = "draft" | "published";

export interface PublicArticleSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  category: string;
  location: string;
  authorName: string;
  coverImageUrl: string | null;
  galleryImages: string[];
  publishedAt: string | null;
  /** Label siap tampil ("9 Nov 2026, 09.00 WIB") atau "—" bila belum terbit. */
  publishedAtWib: string;
}

export interface PublicArticleDetail extends PublicArticleSummary {
  content: string[];
}

export interface ArticleRecord extends PublicArticleSummary {
  status: ArticleStatus;
  // Khusus internal admin (BR-14, FR-121: tidak boleh terekspos ke publik)
  clicksCount: number;
  sharesCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ArticleRecordDetail extends ArticleRecord {
  content: string[];
}

export interface ArticleSummaryMeta {
  totalArticles: number;
  totalClicks: number;
  totalPublished: number;
  totalDraft: number;
  totalShares: number;
}

export interface ArticlePaginationMeta {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface ArticleOptionsMeta {
  categories: string[];
  locations: string[];
}

export interface PublicArticleFilters {
  q?: string;
  category?: string;
  location?: string;
  page?: number;
  perPage?: number;
}

export interface AdminArticleFilters extends PublicArticleFilters {
  status?: ArticleStatus;
  sort?: "latest" | "most_clicked";
}

export interface PublicArticleList {
  articles: PublicArticleSummary[];
  pagination: ArticlePaginationMeta;
  options: ArticleOptionsMeta;
}

export interface AdminArticleList {
  articles: ArticleRecord[];
  summary: ArticleSummaryMeta;
  pagination: ArticlePaginationMeta;
  options: ArticleOptionsMeta;
}

/** Isian form admin. Field yang tidak diisi tidak dikirim, jadi nilai lama di server tetap. */
export interface ArticleFormValues {
  title?: string;
  subtitle?: string;
  excerpt?: string;
  category?: string;
  location?: string;
  authorName?: string;
  content?: string;
  status?: ArticleStatus;
  /** ISO 8601 dengan offset. */
  publishedAt?: string;
  /** Hanya berkas baru; gambar lama tidak dikirim ulang. */
  coverImage?: File;
  galleryImages?: File[];
}
