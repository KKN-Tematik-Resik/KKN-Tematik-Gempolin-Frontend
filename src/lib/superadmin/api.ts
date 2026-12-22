// Fetcher superadmin untuk Server Component dan Server Action dengan token cookie.
import type { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  adminListResponseSchema,
  adminResponseSchema,
  sessionsResponseSchema,
  superadminDashboardResponseSchema,
  type AdminUser,
} from "@/lib/superadmin/schemas";

export type SuperadminDashboard = z.infer<typeof superadminDashboardResponseSchema>["data"];
export type Session = z.infer<typeof sessionsResponseSchema>["data"]["sessions"][number];

export async function getAdmins(token: string, sort?: string, page?: number) {
  const res = await apiFetch({
    path: "/v1/superadmin/admins",
    query: { sort, page },
    schema: adminListResponseSchema,
    token,
  });
  return { admins: res.data.admins, meta: res.meta };
}

// Pencarian dan filter status lokal harus mencakup seluruh akun, termasuk halaman berikutnya.
export async function getAdminDirectory(token: string, sort: string) {
  const { admins, meta } = await getAdmins(token, sort);
  if (!meta || meta.last_page === 1 || admins.length >= meta.total) {
    return { admins, total: meta?.total };
  }
  const remaining = await Promise.all(
    Array.from({ length: meta.last_page - meta.current_page }, (_, index) =>
      getAdmins(token, sort, meta.current_page + index + 1),
    ),
  );
  return { admins: admins.concat(...remaining.map((page) => page.admins)), total: meta.total };
}

export async function getAdminDetail(token: string, id: number): Promise<AdminUser> {
  const res = await apiFetch({
    path: `/v1/superadmin/admins/${id}`,
    schema: adminResponseSchema,
    token,
  });
  return res.data.admin;
}

export async function getSuperadminDashboard(token: string): Promise<SuperadminDashboard> {
  const res = await apiFetch({ path: "/v1/superadmin/dashboard", schema: superadminDashboardResponseSchema, token });
  return res.data;
}

export async function getSessions(token: string): Promise<Session[]> {
  const res = await apiFetch({ path: "/v1/superadmin/sessions", schema: sessionsResponseSchema, token });
  return res.data.sessions;
}
