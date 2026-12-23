"use client";

import { Badge } from "@/components/ui/badge";
import { PaginationControls } from "@/components/ui/pagination";
import { useState, type ReactNode } from "react";

interface Props<T> {
  id?: string;
  title: string;
  caption: ReactNode;
  entity: string;
  rows: T[];
  children: (pageRows: T[]) => ReactNode;
}

const PAGE_SIZE = 10;

export default function PublicTable<T>({ id, title, caption, entity, rows, children }: Props<T>) {
  const [currentPage, setPage] = useState(1);
  const total = Math.ceil(rows.length / PAGE_SIZE);
  const page = Math.min(currentPage, Math.max(1, total));
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, rows.length);

  return (
    <section id={id} tabIndex={-1} className="min-w-0 scroll-mt-36 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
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
        <PaginationControls
          page={page}
          total={total}
          onPageChange={setPage}
          label={title}
        />
      </div>
    </section>
  );
}
