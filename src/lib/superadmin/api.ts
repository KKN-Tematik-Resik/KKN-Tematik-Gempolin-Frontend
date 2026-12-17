// Fetcher superadmin (server-only: dipanggil dari Server Component dengan token cookie).
import type { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  adminListResponseSchema,
  sessionsResponseSchema,
  superadminDashboardResponseSchema,
  type AdminUser,
} from "@/lib/superadmin/schemas";

export type SuperadminDashboard = z.infer<typeof superadminDashboardResponseSchema>["data"];
export type Session = z.infer<typeof sessionsResponseSchema>["data"]["sessions"][number];

// A4: tanpa `page`, backend mengembalikan semua admin (jumlahnya kecil).
export async function getAdmins(token: string, sort?: string): Promise<AdminUser[]> {
  const res = await apiFetch({
    path: "/v1/superadmin/admins",
    query: sort ? { sort } : undefined,
    schema: adminListResponseSchema,
    token,
  });
  return res.data.admins;
}

export async function getSuperadminDashboard(token: string): Promise<SuperadminDashboard> {
  const res = await apiFetch({ path: "/v1/superadmin/dashboard", schema: superadminDashboardResponseSchema, token });
  return res.data;
}

export async function getSessions(token: string): Promise<Session[]> {
  const res = await apiFetch({ path: "/v1/superadmin/sessions", schema: sessionsResponseSchema, token });
  return res.data.sessions;
}
