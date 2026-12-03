import PublicLayout from "@/layout/public-layout";
import {
  getPublishedPublicArticles,
  getPublicArticleCategories,
} from "@/lib/article-service";
import type { Metadata } from "next";
import ArticleListClient from "./components/article-list-client";

export const metadata: Metadata = {
  title: "Aktivitas Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Daftar aktivitas, edukasi pemilahan sampah, dan informasi kegiatan pengelolaan lingkungan Kelurahan Gempolsari.",
};

// Server Component (Pre-Task Checklist #1)
export default function PublicArticlesPage() {
  const articles = getPublishedPublicArticles();
  const categories = getPublicArticleCategories();

  return (
    <PublicLayout>
      <ArticleListClient articles={articles} categories={categories} />
    </PublicLayout>
  );
}
