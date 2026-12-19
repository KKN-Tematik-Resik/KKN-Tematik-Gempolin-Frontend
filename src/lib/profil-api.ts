// Profil Admin Kelurahan (server-only: dipanggil dari Server Component / Server Action dengan token cookie).
import { z } from "zod";
import type { ChangePasswordFormData } from "@/app/admin/profil/components/schema";
import { apiFetch } from "@/lib/api/client";

export const adminProfileResponseSchema = z.object({
  data: z.object({ id: z.number().int(), name: z.string(), email: z.string().nullable() }),
});

export const adminSessionsResponseSchema = z.object({
  data: z.object({
    sessions: z.array(
      z.object({
        id: z.union([z.number().int(), z.string()]),
        device_label: z.string().nullable(),
        created_at: z.string().nullable(),
        last_used_at: z.string().nullable(),
        expires_at: z.string().nullable(),
        current: z.boolean(),
      }),
    ),
  }),
  meta: z.object({ idle_timeout_minutes: z.number().int().positive() }),
});

export const adminPasswordResponseSchema = z.object({
  data: z.object({ other_sessions_terminated: z.boolean() }),
});

export type AdminProfile = z.infer<typeof adminProfileResponseSchema>["data"];
export type AdminSession = z.infer<typeof adminSessionsResponseSchema>["data"]["sessions"][number];

export async function getAdminProfile(token: string): Promise<AdminProfile> {
  const res = await apiFetch({ path: "/v1/admin/profile", schema: adminProfileResponseSchema, token });
  return res.data;
}

export async function getAdminSessions(
  token: string,
): Promise<{ sessions: AdminSession[]; idleTimeoutMinutes: number }> {
  const res = await apiFetch({ path: "/v1/admin/profile/sessions", schema: adminSessionsResponseSchema, token });
  return { sessions: res.data.sessions, idleTimeoutMinutes: res.meta.idle_timeout_minutes };
}

export async function putAdminPassword(
  { revoke_other_sessions, ...passwords }: ChangePasswordFormData,
  token: string,
): Promise<{ other_sessions_terminated: boolean }> {
  const res = await apiFetch({
    path: "/v1/admin/profile/password",
    method: "PUT",
    schema: adminPasswordResponseSchema,
    body: { ...passwords, end_other_sessions: revoke_other_sessions },
    token,
  });
  return res.data;
}
