"use client";

import ArticleCoverPlaceholder from "@/components/shared/article-cover-placeholder";
import ArticlePagination from "@/components/shared/article-pagination";
import { Badge } from "@/components/ui/badge";
import { useArticleFilters } from "@/hooks/use-article-filters";
import { Link } from "@/i18n/navigation";
import { MapIcon, RegenerateIcon, SearchIcon } from "@/icons";
import { useDynamicTranslations } from "@/lib/dynamic-translate";
import type { PublicArticleList } from "@/types/article";
import { cn } from "@/utils";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo } from "react";

export default function ArticleListClient({
  articles,
  options,
  pagination,
}: PublicArticleList) {
  const locale = useLocale();
  const t = useTranslations("public.articles");
  const { search, setSearch, category, location, change, reset, setPage, isPending } =
    useArticleFilters();
  const isFiltered = Boolean(category || search || location);

  const dynamicTexts = useMemo(() => {
    const items = [...options.categories, ...options.locations];
    for (const article of articles) {
      items.push(
        article.title,
        article.excerpt ?? "",
        article.location,
        article.publishedAtWib,
        article.category,
      );
    }
    return items;
  }, [articles, options]);

  const tr = useDynamicTranslations(dynamicTexts, locale);

  return (
    <div aria-busy={isPending} data-no-translate="true" className="space-y-6">
      {/* Header & Pencarian Ringkas */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-4 border-b border-gray-100 pb-4 lg:flex-row lg:items-center lg:justify-between dark:border-gray-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {t("title")}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {t("subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-gray-400">
                <SearchIcon className="size-4" />
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchAria")}
                className="h-10 w-full rounded-lg border border-gray-200 bg-white ps-9 pe-3 text-sm text-gray-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <select
              aria-label={t("location")}
              value={location}
              onChange={(e) => change("location", e.target.value)}
              className="h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-white ps-3 pe-8 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 sm:w-48 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-brand-400"
            >
              <option value="">{t("allLocations")}</option>
              {options.locations.map((item) => (
                <option key={item} value={item}>{tr(item)}</option>
              ))}
            </select>

            {isFiltered && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <RegenerateIcon className="size-4 text-gray-500 dark:text-gray-400" />
                <span>{t("reset")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Kategori */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {["", ...options.categories].map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => change("category", cat)}
              className={cn(
                "min-h-10 max-w-full rounded-lg px-3 py-1.5 text-xs font-semibold wrap-anywhere transition sm:text-sm",
                category === cat
                  ? "bg-brand-700 text-white dark:bg-brand-700 dark:text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700",
              )}
            >
              {cat ? tr(cat) : t("allCategories")}
            </button>
          ))}
        </div>
      </section>

      {/* Daftar Aktivitas */}
      {articles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {pagination.currentPage > pagination.lastPage
              ? t("missingPage")
              : isFiltered ? t("emptySearch") : t("emptyPublished")}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={reset}
              className="mt-3 min-h-10 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              {t("showAll")}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => {
            const titleText = tr(article.title);
            const excerptText = tr(article.excerpt ?? "");
            const locationText = tr(article.location);
            const dateText = tr(article.publishedAtWib);
            const categoryText = tr(article.category);

            return (
              <Link
                key={article.id}
                href={`/aktivitas/${article.slug}`}
                prefetch={false} // GET detail dihitung sebagai klik di backend
                className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-theme-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-700"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                  {article.coverImageUrl ? (
                    <Image
                      src={article.coverImageUrl}
                      alt={titleText}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : <ArticleCoverPlaceholder />}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <Badge variant="light" color="primary" size="sm">
                      {categoryText}
                    </Badge>
                    <h2 className="mt-2.5 line-clamp-2 text-base font-bold leading-snug text-gray-900 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                      {titleText}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
                      {excerptText}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-gray-700 dark:text-gray-300">
                      <MapIcon className="size-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
                      <span>{locationText}</span>
                    </span>
                    <span>{dateText}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ArticlePagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
