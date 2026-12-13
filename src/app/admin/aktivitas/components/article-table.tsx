"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import type { ArticleCategory, ArticleRecord } from "@/types/article";
import Image from "next/image";
import { useMemo, useState } from "react";

interface ArticleTableProps {
  articles: ArticleRecord[];
  onAddNew: () => void;
  onEdit: (article: ArticleRecord) => void;
  onDelete: (article: ArticleRecord) => void;
}

const ITEMS_PER_PAGE = 10;

const CATEGORY_OPTIONS: ArticleCategory[] = [
  "Edukasi",
  "Kegiatan Warga",
  "Pengumuman",
  "Inovasi",
];

function buildPageRange(current: number, total: number): (number | string)[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | string)[] = [1];
  if (current > 3) pages.push("ellipsis-start");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("ellipsis-end");
  pages.push(total);
  return pages;
}

export default function ArticleTable({
  articles,
  onAddNew,
  onEdit,
  onDelete,
}: ArticleTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query)
      );
    });
  }, [articles, searchQuery, selectedCategory]);

  const hasActiveFilters =
    selectedCategory !== "all" || searchQuery.trim() !== "";

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setCurrentPage(1);
  };

  const totalPages = Math.max(
    1,
    Math.ceil(filteredArticles.length / ITEMS_PER_PAGE),
  );
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE;
  const paginatedArticles = filteredArticles.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const startItem = filteredArticles.length === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(
    startIndex + ITEMS_PER_PAGE,
    filteredArticles.length,
  );
  const pageNumbers = buildPageRange(activePage, totalPages);

  return (
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      {/* Header Tabel + Tombol Tambah */}
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Daftar Aktivitas Publik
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

      {/* Filter Bar 1 Baris (Flex Ringkas) */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-3 sm:flex-row sm:items-center dark:border-gray-800/80 dark:bg-white/[0.02]">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari judul, sub judul, atau lokasi aktivitas..."
            aria-label="Cari aktivitas"
            className="h-9 w-full rounded-lg border border-gray-300 bg-white ps-8 pe-3 text-xs text-gray-800 placeholder-gray-400 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="filter-kategori-aktivitas" className="sr-only">
            Kategori
          </label>
          <select
            id="filter-kategori-aktivitas"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 w-full rounded-lg border border-gray-300 bg-white ps-3 pe-9 text-xs text-gray-800 transition outline-none hover:border-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">Semua Kategori</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasActiveFilters}
          onClick={handleResetFilters}
          className="h-9 shrink-0 gap-1.5 text-xs"
        >
          <RegenerateIcon className="size-3.5" />
          <span>Reset Filter</span>
        </Button>
      </div>

      {/* Tabel Data Aktivitas */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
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
                Tanggal Terbit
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
            {paginatedArticles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <PageIcon className="size-8 text-gray-300 dark:text-gray-600" />
                    <p className="font-medium text-gray-700 dark:text-gray-300">
                      {articles.length === 0
                        ? "Belum ada aktivitas tersimpan"
                        : "Tidak ada aktivitas yang sesuai"}
                    </p>
                    <p className="text-xs text-gray-400">
                      {articles.length === 0
                        ? "Tekan tombol Tambah Aktivitas untuk mempublikasikan konten baru."
                        : "Coba ubah kata kunci pencarian atau kategori."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedArticles.map((article) => (
                <TableRow
                  key={article.id}
                  className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800/80 dark:hover:bg-gray-800/40"
                >
                  <TableCell className="py-3.5 ps-4 pe-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                        <Image
                          src={article.coverImage}
                          alt={article.title}
                          fill
                          sizes="64px"
                          unoptimized={
                            article.coverImage.startsWith("data:") ||
                            article.coverImage.startsWith("blob:")
                          }
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium text-gray-900 dark:text-white">
                          {article.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-500 dark:text-gray-400">
                          {article.subtitle}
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
                    <span className="text-xs text-gray-600 tabular-nums dark:text-gray-400">
                      {article.publishedAtWib}
                    </span>
                  </TableCell>

                  <TableCell className="px-3 py-3.5 text-end">
                    <span className="text-sm font-semibold text-gray-900 tabular-nums dark:text-white">
                      {article.clickCount.toLocaleString("id-ID")}
                    </span>{" "}
                    <span className="text-xs text-gray-400">klik</span>
                  </TableCell>

                  <TableCell className="px-3 py-3.5 text-end">
                    <span className="text-sm font-semibold text-gray-900 tabular-nums dark:text-white">
                      {article.shareCount.toLocaleString("id-ID")}
                    </span>{" "}
                    <span className="text-xs text-gray-400">kali</span>
                  </TableCell>

                  <TableCell className="py-3.5 ps-3 pe-4 text-end">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/aktivitas/${article.slug}`}
                        target="_blank"
                        title="Lihat Halaman Publik"
                        className="inline-flex size-8 items-center justify-center rounded-lg text-gray-600 transition hover:bg-gray-100 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-400"
                      >
                        <EyeIcon className="size-4" />
                        <span className="sr-only">Lihat</span>
                      </Link>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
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
                        size="sm"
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

      {/* Footer Paginasi Terpadu Dual-Mode (AGENTS.md §4.F) */}
      <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row dark:border-gray-800">
        <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Menampilkan{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {startItem}–{endItem}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {filteredArticles.length}
          </span>{" "}
          aktivitas
        </p>

        {totalPages > 1 ? (
          <>
            <div className="flex items-center gap-2 sm:hidden">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={activePage <= 1}
                onClick={() => setCurrentPage(Math.max(1, activePage - 1))}
              >
                Sebelumnya
              </Button>
              <span className="text-xs font-medium text-gray-700 tabular-nums dark:text-gray-300">
                Hal. {activePage} dari {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={activePage >= totalPages}
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, activePage + 1))
                }
              >
                Berikutnya
              </Button>
            </div>

            <Pagination className="mx-0 hidden w-auto justify-end sm:flex">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    text="Sebelumnya"
                    onClick={() => setCurrentPage(Math.max(1, activePage - 1))}
                    disabled={activePage <= 1}
                    className="cursor-pointer text-xs"
                  />
                </PaginationItem>

                {pageNumbers.map((page) =>
                  typeof page === "string" ? (
                    <PaginationItem key={page}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        isActive={page === activePage}
                        onClick={() => setCurrentPage(page)}
                        className="cursor-pointer text-xs tabular-nums"
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                <PaginationItem>
                  <PaginationNext
                    text="Berikutnya"
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, activePage + 1))
                    }
                    disabled={activePage >= totalPages}
                    className="cursor-pointer text-xs"
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </>
        ) : null}
      </div>
    </section>
  );
}
