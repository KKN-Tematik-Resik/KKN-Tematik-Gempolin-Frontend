"use client";

import ArticleCoverPlaceholder from "@/components/shared/article-cover-placeholder";
import ArticlePagination from "@/components/shared/article-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useArticleFilters } from "@/hooks/use-article-filters";
import { Link } from "@/i18n/navigation";
import {
  EyeIcon,
  PageIcon,
  PencilIcon,
  PlusIcon,
  RegenerateIcon,
  SearchIcon,
  TrashBinIcon,
} from "@/icons";
import type { AdminArticleList, ArticleRecord } from "@/types/article";
import Image from "next/image";
import { useTranslations } from "next-intl";

interface ArticleTableProps extends Omit<AdminArticleList, "summary"> {
  onAddNew: () => void;
  onEdit: (article: ArticleRecord) => void;
  onDelete: (article: ArticleRecord) => void;
}

const selectClass = "h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white ps-3 pe-6 text-sm text-gray-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-brand-400";

export default function ArticleTable({
  articles,
  options,
  pagination,
  onAddNew,
  onEdit,
  onDelete,
}: ArticleTableProps) {
  const t = useTranslations("adminArticles");
  const { search, setSearch, category, location, status, sort, change, reset, setPage, isPending } =
    useArticleFilters();
  const hasActiveFilters = Boolean(search || category || location || status);

  return (
    <section aria-busy={isPending} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      {/* Header Tabel + Tombol Tambah */}
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            {t("list")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Kelola publikasi aktivitas, sub judul, gambar dokumentasi, dan pantau jumlah klik pembaca.
          </p>
        </div>

        <Button
          type="button"
          onClick={onAddNew}
          className="flex w-full items-center justify-center gap-1.5 sm:w-auto"
        >
          <PlusIcon className="size-4" />
          <span>Tambah Aktivitas</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3 sm:grid-cols-3 2xl:grid-cols-6 dark:bg-gray-800/40">
        <div className="relative">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("search")}
            aria-label={t("search")}
            className="h-11 w-full rounded-lg border border-gray-300 bg-white ps-9 pe-3 text-sm text-gray-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-brand-400"
          />
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
        </div>
        <select
          aria-label={t("category")}
          value={category}
          onChange={(e) => change("category", e.target.value)}
          className={selectClass}
        >
          <option value="">{t("allCategories")}</option>
          {options.categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select
          aria-label={t("location")}
          value={location}
          onChange={(e) => change("location", e.target.value)}
          className={selectClass}
        >
          <option value="">{t("allLocations")}</option>
          {options.locations.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select
          aria-label={t("status")}
          value={status}
          onChange={(e) => change("status", e.target.value)}
          className={selectClass}
        >
          <option value="">{t("allStatuses")}</option>
          <option value="draft">{t("draft")}</option>
          <option value="published">{t("published")}</option>
        </select>
        <select
          aria-label={t("sort")}
          value={sort}
          onChange={(e) => change("sort", e.target.value)}
          className={selectClass}
        >
          <option value="latest">{t("latest")}</option>
          <option value="most_clicked">{t("mostClicked")}</option>
        </select>
        <Button
          type="button"
          variant="outline"
          disabled={!hasActiveFilters && sort === "latest"}
          onClick={reset}
          className="h-11 gap-1.5"
        >
          <RegenerateIcon className="size-4" />
          <span>{t("reset")}</span>
        </Button>
      </div>

      {/* Tabel Data Aktivitas */}
      <div className="overflow-x-auto tabular-nums">
        <Table>
          <TableHeader className={articles.length === 0 ? "sr-only" : undefined}>
            <TableRow className="border-b border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/40">
              <TableCell
                isHeader
                className="py-3.5 ps-4 pe-3 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Judul &amp; Sub Judul
              </TableCell>
              <TableCell
                isHeader
                className="px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Kategori
              </TableCell>
              <TableCell
                isHeader
                className="px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Lokasi
              </TableCell>
              <TableCell
                isHeader
                className="px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                {t("status")}
              </TableCell>
              <TableCell
                isHeader
                className="px-3 py-3.5 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Jumlah Klik
              </TableCell>
              <TableCell
                isHeader
                className="px-3 py-3.5 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Dibagikan
              </TableCell>
              <TableCell
                isHeader
                className="py-3.5 ps-3 pe-4 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Aksi
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {articles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <PageIcon className="size-8 text-gray-300 dark:text-gray-600" />
                    <p className="font-medium text-gray-700 dark:text-gray-300">
                      {pagination.currentPage > pagination.lastPage
                        ? t("missingPage")
                        : hasActiveFilters ? t("emptySearch") : t("empty")}
                    </p>
                    {pagination.currentPage <= pagination.lastPage ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {hasActiveFilters ? t("filterHint") : t("addHint")}
                      </p>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              articles.map((article) => (
                <TableRow
                  key={article.id}
                  className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800/80 dark:hover:bg-gray-800/40"
                >
                  <TableCell className="py-3.5 ps-4 pe-3">
                    <div className="flex min-w-52 items-center gap-3">
                      <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                        {article.coverImageUrl ? (
                          <Image
                            src={article.coverImageUrl}
                            alt={article.title}
                            fill
                            sizes="64px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : <ArticleCoverPlaceholder compact />}
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium text-gray-900 dark:text-white">
                          {article.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-500 dark:text-gray-400">
                          {article.subtitle ?? "—"}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3.5">
                    <Badge variant="light" color="primary" size="sm">
                      {article.category}
                    </Badge>
                  </TableCell>

                  <TableCell className="px-3 py-3.5">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {article.location}
                    </span>
                  </TableCell>

                  <TableCell className="px-3 py-3.5">
                    <Badge color={article.status === "published" ? "success" : "gray"} size="sm">
                      {t(article.status)}
                    </Badge>
                    {article.status === "published" ? (
                      <span className="mt-1 block text-xs text-gray-600 tabular-nums dark:text-gray-400">
                        {article.publishedAtWib}
                      </span>
                    ) : null}
                  </TableCell>

                  <TableCell className="px-3 py-3.5 text-end">
                    <span className="text-sm font-semibold text-gray-900 tabular-nums dark:text-white">
                      {article.clicksCount.toLocaleString("id-ID")}
                    </span>{" "}
                    <span className="text-xs text-gray-400">klik</span>
                  </TableCell>

                  <TableCell className="px-3 py-3.5 text-end">
                    <span className="text-sm font-semibold text-gray-900 tabular-nums dark:text-white">
                      {article.sharesCount.toLocaleString("id-ID")}
                    </span>{" "}
                    <span className="text-xs text-gray-400">kali</span>
                  </TableCell>

                  <TableCell className="py-3.5 ps-3 pe-4 text-end">
                    <div className="relative flex items-center justify-end gap-1">
                      {article.status === "published" ? (
                        <Link
                          href={`/aktivitas/${article.slug}`}
                          target="_blank"
                          prefetch={false} // GET detail dihitung sebagai klik di backend
                          title="Lihat Halaman Publik"
                          className="inline-flex size-10 items-center justify-center rounded-lg text-gray-600 transition hover:bg-gray-100 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-400"
                        >
                          <EyeIcon className="size-4" />
                          <span className="sr-only">Lihat</span>
                        </Link>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(article)}
                        className="text-gray-600 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400"
                        title="Ubah Aktivitas"
                      >
                        <PencilIcon className="size-4" />
                        <span className="sr-only">Ubah</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(article)}
                        className="text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                        title="Hapus Aktivitas"
                      >
                        <TrashBinIcon className="size-4" />
                        <span className="sr-only">Hapus</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ArticlePagination pagination={pagination} onPageChange={setPage} />
    </section>
  );
}
