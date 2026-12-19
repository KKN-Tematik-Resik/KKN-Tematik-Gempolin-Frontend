"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter } from "@/i18n/navigation";
import {
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashBinIcon,
  UserIcon,
} from "@/icons";
import { fetchAdminDetail } from "@/lib/superadmin/actions";
import type { AdminUser } from "@/types/super-admin";
import { cn, formatNumber } from "@/utils";
import { unstable_rethrow } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  clampAdminPage,
  filterAndSortAdmins,
  getAdminPageTokens,
  type AdminSortKey,
  type AdminStatusFilter,
} from "./admin-table-utils";

interface AdminTableProps {
  admins: AdminUser[];
  totalAdmins?: number;
  sort: AdminSortKey;
  onAddNew: () => void;
  onEdit: (admin: AdminUser) => void;
  onDelete: (admin: AdminUser) => void;
}

const PAGE_SIZE = 10;

const SORT_OPTIONS: Array<{ value: AdminSortKey; label: string }> = [
  { value: "created_at", label: "Terbaru Dibuat" },
  { value: "name", label: "Nama (A–Z)" },
  { value: "username", label: "Username (A–Z)" },
];

const STATUS_OPTIONS: Array<{ value: AdminStatusFilter; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
];

function formatDate(isoString: string | null): string {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(d);
  } catch {
    return isoString;
  }
}

function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  const text = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
  return `${text} WIB`;
}

export default function AdminTable({
  admins,
  totalAdmins,
  sort,
  onAddNew,
  onEdit,
  onDelete,
}: AdminTableProps) {
  const router = useRouter();
  const [sorting, startSorting] = useTransition();
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>("all");
  const [requestedPage, setRequestedPage] = useState(1);

  const filteredAdmins = useMemo(
    () => filterAndSortAdmins(admins, { search, statusFilter, sort }),
    [admins, search, statusFilter, sort],
  );

  const totalItems = search.trim() || statusFilter !== "all"
    ? filteredAdmins.length
    : totalAdmins ?? admins.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = clampAdminPage(requestedPage, totalItems, PAGE_SIZE);
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const paginatedAdmins = useMemo(
    () => filteredAdmins.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredAdmins, startIndex],
  );

  const visiblePages = useMemo(
    () => getAdminPageTokens(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const displayStart = totalItems > 0 ? startIndex + 1 : 0;
  const displayEnd = Math.min(startIndex + PAGE_SIZE, totalItems);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setRequestedPage(1);
  };

  const handleStatusChange = (value: AdminStatusFilter) => {
    setStatusFilter(value);
    setRequestedPage(1);
  };

  const handleSortChange = (value: AdminSortKey) => {
    startSorting(() => {
      setRequestedPage(1);
      router.replace(`/super-admin?sort=${value}`, { scroll: false });
    });
  };

  const handleEdit = async (id: number) => {
    setDetailError(null);
    setLoadingId(id);
    try {
      const result = await fetchAdminDetail(id);
      if (result.ok) onEdit(result.data);
      else setDetailError(result.message);
    } catch (error) {
      unstable_rethrow(error);
      setDetailError("Detail akun gagal dimuat. Periksa koneksi Anda dan coba lagi.");
    } finally {
      setLoadingId(null);
    }
  };

  const handlePageChange = (page: number) => {
    setRequestedPage(clampAdminPage(page, totalItems, PAGE_SIZE));
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
      {/* Header Bar: Filter, Pencarian, Urutan & Tombol Tambah */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Pencarian */}
          <div className="relative w-full sm:max-w-xs">
            <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-gray-400">
              <SearchIcon className="size-4" />
            </span>
            <Input
              type="text"
              placeholder="Cari nama, username, atau email..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="ps-9"
            />
          </div>

          {/* Filter Status */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Status:
            </span>
            <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-800 dark:bg-gray-800/60">
              {STATUS_OPTIONS.map((option) => {
                const isActive = statusFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleStatusChange(option.value)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      isActive && option.value === "aktif"
                        ? "bg-white text-emerald-700 shadow-xs dark:bg-gray-700 dark:text-emerald-400"
                        : isActive
                          ? "bg-white text-gray-900 shadow-xs dark:bg-gray-700 dark:text-white"
                          : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Urutkan */}
          <div className="w-full sm:w-44">
            <Select
              items={SORT_OPTIONS}
              value={sort}
              disabled={sorting}
              onValueChange={(value) => {
                if (
                  value === "created_at" ||
                  value === "name" ||
                  value === "username"
                ) {
                  handleSortChange(value);
                }
              }}
            >
              <SelectTrigger size="sm" aria-label="Urutkan daftar admin">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tombol Tambah Admin Baru */}
        <div>
          <Button
            type="button"
            onClick={onAddNew}
            disabled={loadingId !== null}
            className="flex w-full items-center justify-center gap-1.5 sm:w-auto"
          >
            <PlusIcon className="size-4" />
            <span>Tambah Admin</span>
          </Button>
        </div>
      </div>

      <span role="status" className="sr-only">
        {loadingId !== null ? "Memuat detail akun admin…" : null}
      </span>
      {detailError ? (
        <p role="alert" className="mb-3 text-sm text-pretty text-red-700 dark:text-red-400">
          {detailError}
        </p>
      ) : null}

      {/* Tabel Data Admin */}
      <div className="overflow-x-auto tabular-nums" aria-busy={sorting}>
        <Table>
          <TableHeader>
            <TableRow className="border-b border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/40">
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-4 pe-3 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Nama Lengkap
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Username
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Email
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Kelurahan
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Status
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Tanggal Dibuat
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap px-3 py-3.5 text-start text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Terakhir Login
              </TableCell>
              <TableCell
                isHeader
                className="whitespace-nowrap py-3.5 ps-3 pe-4 text-end text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400"
              >
                Aksi
              </TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedAdmins.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <UserIcon className="size-8 text-gray-300 dark:text-gray-600" />
                    <p className="font-medium text-gray-700 dark:text-gray-300">
                      {admins.length === 0
                        ? "Belum ada akun admin terdaftar"
                        : "Tidak ada akun admin yang cocok"}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {admins.length === 0
                        ? "Klik Tambah Admin untuk membuat akun Admin Kelurahan baru."
                        : "Coba ubah kata kunci pencarian atau filter status."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedAdmins.map((admin) => (
                <TableRow
                  key={admin.id}
                  className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800/80 dark:hover:bg-gray-800/40"
                >
                  {/* Nama Lengkap */}
                  <TableCell className="py-3.5 ps-4 pe-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-400">
                        {admin.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {admin.name}
                      </span>
                    </div>
                  </TableCell>

                  {/* Username */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    <span className="font-mono text-xs text-gray-600 dark:text-gray-400">
                      @{admin.username}
                    </span>
                  </TableCell>

                  {/* Email */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {admin.email ?? "—"}
                    </span>
                  </TableCell>

                  {/* Kelurahan */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {admin.kelurahan ?? "—"}
                    </span>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    {admin.is_active ? (
                      <Badge variant="light" color="success" size="sm">
                        Aktif
                      </Badge>
                    ) : (
                      <Badge variant="light" color="gray" size="sm">
                        Nonaktif
                      </Badge>
                    )}
                  </TableCell>

                  {/* Tanggal Dibuat */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    <span className="text-xs tabular-nums text-gray-600 dark:text-gray-400">
                      {formatDate(admin.created_at)}
                    </span>
                  </TableCell>

                  {/* Terakhir Login */}
                  <TableCell className="whitespace-nowrap px-3 py-3.5">
                    <span className="text-xs tabular-nums text-gray-600 dark:text-gray-400">
                      {formatDateTime(admin.last_login_at)}
                    </span>
                  </TableCell>

                  {/* Aksi */}
                  <TableCell className="whitespace-nowrap py-3.5 ps-3 pe-4 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(admin.id)}
                        disabled={loadingId !== null}
                        aria-label={loadingId === admin.id
                          ? `Memuat detail akun ${admin.username}`
                          : `Edit akun ${admin.username}`}
                        className="text-gray-600 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400"
                        title="Edit Akun"
                      >
                        {loadingId === admin.id ? (
                          <span>Memuat…</span>
                        ) : (
                          <PencilIcon className="size-4" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(admin)}
                        disabled={loadingId !== null}
                        aria-label={`Hapus akun ${admin.username}`}
                        className="text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                        title="Hapus Akun"
                      >
                        <TrashBinIcon className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Footer Paginasi Terpadu (AGENTS.md §4.F) */}
      <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row dark:border-gray-800">
        <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
          Menampilkan{" "}
          <span className="font-semibold text-gray-700 dark:text-gray-200">
            {formatNumber(displayStart)}–{formatNumber(displayEnd)}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-gray-700 dark:text-gray-200">
            {formatNumber(totalItems)}
          </span>{" "}
          akun admin
        </p>

        {totalPages > 1 ? (
          <div className="flex items-center">
            {/* Mobile Compact Stepper (< sm) */}
            <div className="flex items-center gap-2 sm:hidden">
              <span className="text-xs font-medium text-gray-600 tabular-nums dark:text-gray-300">
                Hal. {formatNumber(currentPage)} dari {formatNumber(totalPages)}
              </span>
              <Pagination className="w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      size="icon"
                      disabled={currentPage <= 1}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage - 1);
                      }}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      size="icon"
                      disabled={currentPage >= totalPages}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>

            {/* Desktop Full Pagination (>= sm) */}
            <div className="hidden sm:block">
              <Pagination className="w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      text="Sebelumnya"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage - 1);
                      }}
                    />
                  </PaginationItem>

                  {visiblePages.map((token) =>
                    token === "ellipsis-start" || token === "ellipsis-end" ? (
                      <PaginationItem key={token}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={`page-${token}`}>
                        <PaginationLink
                          href="#"
                          isActive={token === currentPage}
                          className="tabular-nums"
                          onClick={(e) => {
                            e.preventDefault();
                            handlePageChange(token);
                          }}
                        >
                          {token}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      text="Berikutnya"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
