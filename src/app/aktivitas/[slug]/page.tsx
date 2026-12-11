import { Link } from "@/i18n/navigation";
import { ArrowLeftIcon, PageIcon } from "@/icons";
import PublicLayout from "@/layout/public-layout";
import { getPublishedPublicArticleBySlug } from "@/lib/article-service";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import ArticleDetailClient from "../components/article-detail-client";

interface ArticleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getPublishedPublicArticleBySlug(slug);

  if (!article) {
    return {
      title: "Aktivitas Tidak Ditemukan | Gempolin Kelurahan Gempolsari",
      description:
        "Aktivitas yang Anda cari tidak tersedia atau telah dihapus.",
    };
  }

  return {
    title: `${article.title} | Gempolin Kelurahan Gempolsari`,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      images: [
        {
          url: article.coverImage,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
      images: [article.coverImage],
    },
  };
}

// Server Component (Pre-Task Checklist #1)
export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { slug } = await params;
  const article = getPublishedPublicArticleBySlug(slug);
  const t = await getTranslations("public.articles");

  return (
    <PublicLayout>
      {!article ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            <PageIcon className="size-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">
            {t("notFoundTitle")}
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {t("notFoundDesc")}
          </p>
          <Link
            href="/aktivitas"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600"
          >
            <ArrowLeftIcon className="size-4" />
            <span>{t("backToList")}</span>
          </Link>
        </div>
      ) : (
        <ArticleDetailClient article={article} />
      )}
    </PublicLayout>
  );
}
