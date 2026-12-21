import PublicLayout from "@/layout/public-layout";
import { fetchPublicArticles } from "@/lib/article-api";
import { publicArticleFilters, type ArticleSearchParams } from "@/lib/article-filters";
import type { Metadata } from "next";
import ArticleListClient from "./components/article-list-client";

export const metadata: Metadata = {
  title: "Aktivitas Publik | Gempolin Kelurahan Gempolsari",
  description:
    "Daftar aktivitas, edukasi pemilahan sampah, dan informasi kegiatan pengelolaan lingkungan Kelurahan Gempolsari.",
};

interface Props {
  searchParams: Promise<ArticleSearchParams>;
}

export default async function PublicArticlesPage({ searchParams }: Props) {
  const result = await fetchPublicArticles(publicArticleFilters(await searchParams));

  return (
    <PublicLayout>
      <ArticleListClient {...result} />
    </PublicLayout>
  );
}
