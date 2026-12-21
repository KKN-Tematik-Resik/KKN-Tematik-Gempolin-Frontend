import PublicLayout from "@/layout/public-layout";
import { fetchPublicArticles } from "@/lib/article-api";
import type { Metadata } from "next";
import ArticleListClient from "./components/article-list-client";

export const metadata: Metadata = {
  title: "Aktivitas Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Daftar aktivitas, edukasi pemilahan sampah, dan informasi kegiatan pengelolaan lingkungan Kelurahan Gempolsari.",
};

// Server Component (Pre-Task Checklist #1)
export default async function PublicArticlesPage() {
  // shortcut: hanya 100 artikel pertama karena pencarian & filter masih lokal; pakai query server saat daftar digerakkan URL.
  const { articles, options } = await fetchPublicArticles({ perPage: 100 });

  return (
    <PublicLayout>
      <ArticleListClient articles={articles} categories={options.categories} />
    </PublicLayout>
  );
}
