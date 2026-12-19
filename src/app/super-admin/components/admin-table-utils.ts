import type { AdminUser } from "@/types/super-admin";

export type AdminStatusFilter = "all" | "aktif" | "nonaktif";
export type AdminSortKey = "created_at" | "name" | "username";
export type AdminPageToken = number | "ellipsis-start" | "ellipsis-end";

export function parseAdminSort(value: string | string[] | undefined): AdminSortKey {
  return value === "name" || value === "username" ? value : "created_at";
}

export interface AdminFilterOptions {
  search: string;
  statusFilter: AdminStatusFilter;
  sort?: AdminSortKey;
}

function createdAtMs(iso: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Menyaring dan mengurutkan daftar akun admin untuk AdminTable.
 * - Tanpa sort: pertahankan urutan server.
 * - `created_at`: terbaru di atas (desc)
 * - `name` / `username`: abjad A-Z (id locale)
 */
export function filterAndSortAdmins(
  admins: AdminUser[],
  { search, statusFilter, sort }: AdminFilterOptions,
): AdminUser[] {
  const q = search.trim().toLowerCase();

  const filtered = admins.filter((admin) => {
    const matchSearch =
      q.length === 0 ||
      admin.name.toLowerCase().includes(q) ||
      admin.username.toLowerCase().includes(q) ||
      (admin.email ?? "").toLowerCase().includes(q) ||
      (admin.kelurahan ?? "").toLowerCase().includes(q);

    const matchStatus =
      statusFilter === "all"
        ? true
        : admin.is_active === (statusFilter === "aktif");

    return matchSearch && matchStatus;
  });

  if (!sort) return filtered;
  return filtered.sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
    }
    if (sort === "username") {
      return a.username.localeCompare(b.username, "id", { sensitivity: "base" });
    }
    const diff = createdAtMs(b.created_at) - createdAtMs(a.created_at);
    return diff !== 0 ? diff : b.id - a.id;
  });
}

/**
 * Menjepit nomor halaman paginasi ke rentang valid `1..totalPages`.
 */
export function clampAdminPage(
  requestedPage: number,
  totalItems: number,
  pageSize: number,
): number {
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1 ? Math.trunc(pageSize) : 10;
  const safeTotal =
    Number.isFinite(totalItems) && totalItems > 0 ? Math.trunc(totalItems) : 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const safeRequested = Number.isFinite(requestedPage)
    ? Math.trunc(requestedPage)
    : 1;

  return Math.min(Math.max(1, safeRequested), totalPages);
}

/**
 * Membangun daftar token halaman dengan kunci elipsis unik (tanpa index key).
 */
export function getAdminPageTokens(
  currentPage: number,
  totalPages: number,
): AdminPageToken[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-end", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}
