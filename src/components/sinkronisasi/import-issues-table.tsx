"use client";

import { useState } from "react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { issueMessage, issueSeverityLabel, type ImportIssue } from "@/lib/import/schemas";
import { cn } from "@/utils";

const PAGE_SIZE = 10;
const HEADERS = ["Sheet", "Baris", "Kolom", "Tingkat", "Keterangan"];

interface ImportIssuesTableProps {
  issues: ImportIssue[];
}

// Keterangan selalu dari issueMessage(): teks `message` backend tidak pernah dirender.
export default function ImportIssuesTable({ issues }: ImportIssuesTableProps) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(issues.length / PAGE_SIZE));
  const active = Math.min(page, totalPages);
  const start = (active - 1) * PAGE_SIZE;
  const rows = issues.slice(start, start + PAGE_SIZE);

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader className="bg-gray-50 dark:bg-gray-900">
              <TableRow className="border-b border-gray-200 dark:border-gray-800">
                {HEADERS.map((h) => (
                  <TableCell
                    key={h}
                    isHeader
                    className="px-3 py-2.5 text-start font-semibold whitespace-nowrap text-gray-600 dark:text-gray-300"
                  >
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800/70">
              {rows.map((issue) => (
                <TableRow key={issue.id} className="bg-white dark:bg-transparent">
                  <TableCell className="px-3 py-2 whitespace-nowrap text-gray-700 dark:text-gray-300">
                    {issue.sheet_name}
                  </TableCell>
                  <TableCell className="px-3 py-2 text-gray-700 tabular-nums dark:text-gray-300">
                    {issue.row_number ?? "-"}
                  </TableCell>
                  <TableCell className="px-3 py-2 whitespace-nowrap text-gray-700 dark:text-gray-300">
                    {issue.column_name ?? "-"}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "px-3 py-2 font-medium whitespace-nowrap",
                      issue.severity === "error"
                        ? "text-red-600 dark:text-red-400"
                        : "text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {issueSeverityLabel(issue.severity)}
                  </TableCell>
                  <TableCell className="min-w-56 px-3 py-2 text-gray-700 dark:text-gray-300">
                    {issueMessage(issue)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Menampilkan {start + 1}–{start + rows.length} dari {issues.length} isu
        </p>
        {totalPages > 1 ? (
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  text="Sebelumnya"
                  onClick={() => setPage(active - 1)}
                  disabled={active <= 1}
                  className="cursor-pointer text-xs"
                />
              </PaginationItem>
              <PaginationItem className="text-xs text-gray-500 tabular-nums sm:hidden dark:text-gray-400">
                Hal. {active} dari {totalPages}
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <PaginationItem key={p} className="hidden sm:list-item">
                  <PaginationLink
                    isActive={p === active}
                    onClick={() => setPage(p)}
                    className="cursor-pointer text-xs tabular-nums"
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  text="Berikutnya"
                  onClick={() => setPage(active + 1)}
                  disabled={active >= totalPages}
                  className="cursor-pointer text-xs"
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>
    </div>
  );
}
