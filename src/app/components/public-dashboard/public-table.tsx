"use client";

import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useState, type ReactNode } from "react";

interface Props<T> {
  title: string;
  caption: string;
  entity: string;
  rows: T[];
  children: (pageRows: T[]) => ReactNode;
}

const PAGE_SIZE = 10;

function pageNumbers(page: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, "end", total];
  if (page >= total - 2) return [1, "start", total - 2, total - 1, total];
  return [1, "start", page, "end", total];
}

export default function PublicTable<T>({ title, caption, entity, rows, children }: Props<T>) {
  const [currentPage, setPage] = useState(1);
  const total = Math.ceil(rows.length / PAGE_SIZE);
  const page = Math.min(currentPage, Math.max(1, total));
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, rows.length);

  return (
    <section className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
      <div>
        <h2 className="text-lg font-semibold text-balance text-gray-900 dark:text-white">
          {title}
        </h2>
        <p className="text-sm text-pretty text-gray-500 tabular-nums dark:text-gray-400">
          {caption}
        </p>
      </div>
      {rows.length > 0 ? (
        children(rows.slice(start, end))
      ) : (
        <Badge color="gray" size="sm">
          Data tidak tersedia
        </Badge>
      )}
      <div className="flex flex-col gap-3 text-xs text-gray-600 tabular-nums sm:flex-row sm:items-center sm:justify-between dark:text-gray-400">
        <span aria-live="polite">
          Menampilkan {end > 0 ? `${start + 1}–${end}` : "0"} dari {rows.length} {entity}
        </span>
        {total > 1 ? (
          <Pagination aria-label={title} className="mx-0 items-center justify-between sm:w-auto">
            <span className="sm:hidden">
              Hal. {page} dari {total}
            </span>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  size="icon"
                  aria-label="Halaman sebelumnya"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                />
              </PaginationItem>
              {pageNumbers(page, total).map((n) => (
                <PaginationItem key={n} className="hidden sm:block">
                  {typeof n === "number" ? (
                    <PaginationLink isActive={page === n} onClick={() => setPage(n)}>
                      {n}
                    </PaginationLink>
                  ) : (
                    <PaginationEllipsis />
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  size="icon"
                  aria-label="Halaman berikutnya"
                  disabled={page === total}
                  onClick={() => setPage(page + 1)}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>
    </section>
  );
}
