import PublicLayout from "@/layout/public-layout";
import {
  getPublishedPublicArticles,
  getPublicArticleCategories,
} from "@/lib/article-service";
import type { Metadata } from "next";
import ArticleListClient from "./components/article-list-client";

export const metadata: Metadata = {
  title: "Artikel Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Daftar artikel informasi, edukasi pemilahan sampah, dan berita pengelolaan lingkungan Kelurahan Gempolsari.",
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
