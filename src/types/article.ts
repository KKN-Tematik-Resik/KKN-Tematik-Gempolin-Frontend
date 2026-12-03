// TypeScript Strict Types untuk FS-10: Artikel Publik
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
}

export interface PublicArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  galleryImages?: string[];
  category: ArticleCategory;
  location: string;
  publishedAtWib: string;
}

export interface PublicArticleDetail extends PublicArticleSummary {
  content: string[];
  galleryImages: string[];
}
