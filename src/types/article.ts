// TypeScript Strict Types untuk FS-10: Manajemen Aktivitas / Artikel
// Mematuhi Zero any policy, BR-01 (privasi), dan BR-14 (klik anonim)

export type ArticleCategory =
  | "Edukasi"
  | "Kegiatan Warga"
  | "Pengumuman"
  | "Inovasi";

export type ArticleStatus = "published" | "deleted";

export interface ArticleRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  galleryImages?: string[];
  category: ArticleCategory;
  location: string;
  publishedAtWib: string;
  status: ArticleStatus;
  // Khusus internal admin (FS-10: tidak boleh terekspos ke publik)
  clickCount: number;
  shareCount: number;
}

export interface ArticleFormValues {
  title: string;
  subtitle: string;
  category: ArticleCategory;
  location: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  galleryImages: string[];
}

export interface PublicArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  category: ArticleCategory;
  location: string;
  publishedAtWib: string;
}

export interface PublicArticleDetail extends PublicArticleSummary {
  content: string[];
  galleryImages: string[];
}
