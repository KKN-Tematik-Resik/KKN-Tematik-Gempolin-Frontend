"use server";

import { changePasswordSchema } from "@/app/admin/profil/components/schema";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getApiErrorMessage } from "@/lib/api/client";
import { toActionError, type ActionResult } from "@/lib/api/action-result";
import { getToken } from "@/lib/auth/session";
import { getAdminDetail } from "@/lib/superadmin/api";
import {
  ADMIN_FIELD_MESSAGES,
  adminCreateSchema,
  adminResponseSchema,
  adminUpdateSchema,
  okResponseSchema,
  passwordResponseSchema,
  revokeOthersResponseSchema,
  type AdminUser,
} from "@/lib/superadmin/schemas";

const INVALID_INPUT = getApiErrorMessage(new ApiError("http", 422, ""));
const SESSION_EXPIRED_PATH = "/login?expired=1";

// Server Action bisa dipanggil langsung, jadi setiap action memvalidasi ulang input dan memeriksa token.
async function withToken<T>(
  run: (token: string) => Promise<ActionResult<T>>,
  fieldMessages: Record<string, string> = ADMIN_FIELD_MESSAGES,
): Promise<ActionResult<T>> {
  const token = await getToken();
  if (!token) redirect(SESSION_EXPIRED_PATH);
  try {
    return await run(token);
  } catch (error) {
    // Token ditolak di tengah sesi → ke login dengan banner sesi berakhir (redirect di catch tidak tertangkap lagi).
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toActionError(error, fieldMessages);
  }
}

const PASSWORD_FIELD_MESSAGES = {
  current_password: "Kata sandi saat ini tidak sesuai.",
  new_password: "Kata sandi baru belum memenuhi syarat keamanan.",
};

const validId = (id: number) => Number.isInteger(id) && id > 0;

export async function fetchAdminDetail(id: number): Promise<ActionResult<AdminUser>> {
  if (!validId(id)) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    const admin = await getAdminDetail(token, id);
    return { ok: true, message: "", data: admin };
  });
}

export async function createAdmin(values: unknown): Promise<ActionResult<AdminUser>> {
  const parsed = adminCreateSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    const res = await apiFetch({
      path: "/v1/superadmin/admins",
      method: "POST",
      schema: adminResponseSchema,
      body: parsed.data,
      token,
    });
    return { ok: true, message: "Akun admin berhasil ditambahkan.", data: res.data.admin };
  });
}

export async function updateAdmin(id: number, values: unknown): Promise<ActionResult<AdminUser>> {
  const parsed = adminUpdateSchema.safeParse(values);
  if (!validId(id) || !parsed.success) return { ok: false, message: INVALID_INPUT };
  // Sandi null berarti tidak diubah: jangan kirim field-nya sama sekali.
  const { password, password_confirmation, ...rest } = parsed.data;
  const body = password === null ? rest : { ...rest, password, password_confirmation };
  return withToken(async (token) => {
    const res = await apiFetch({
      path: `/v1/superadmin/admins/${id}`,
      method: "PATCH",
      schema: adminResponseSchema,
      body,
      token,
    });
    return { ok: true, message: "Perubahan akun admin berhasil disimpan.", data: res.data.admin };
  });
}

export async function deleteAdmin(id: number): Promise<ActionResult> {
  if (!validId(id)) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    await apiFetch({ path: `/v1/superadmin/admins/${id}`, method: "DELETE", schema: okResponseSchema, token });
    return { ok: true, message: "Akun admin berhasil dihapus.", data: undefined };
  });
}

export async function changeSuperadminPassword(
  values: unknown,
): Promise<ActionResult<{ revoked_other_sessions_count: number }>> {
  const parsed = changePasswordSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    const res = await apiFetch({
      path: "/v1/superadmin/password",
      method: "PUT",
      schema: passwordResponseSchema,
      body: parsed.data,
      token,
    });
    const n = res.data.revoked_other_sessions_count;
    const note = n > 0 ? ` ${n} sesi di perangkat lain telah dikeluarkan.` : "";
    return { ok: true, message: `Kata sandi berhasil diperbarui.${note}`, data: res.data };
  }, PASSWORD_FIELD_MESSAGES);
}

export async function revokeSession(tokenId: number): Promise<ActionResult> {
  if (!validId(tokenId)) return { ok: false, message: INVALID_INPUT };
  return withToken(async (token) => {
    await apiFetch({ path: `/v1/superadmin/sessions/${tokenId}`, method: "DELETE", schema: okResponseSchema, token });
    return { ok: true, message: "Sesi pada perangkat tersebut telah diakhiri.", data: undefined };
  });
}

export async function revokeOtherSessions(): Promise<ActionResult<{ revoked_count: number }>> {
  return withToken(async (token) => {
    const res = await apiFetch({
      path: "/v1/superadmin/sessions/others",
      method: "DELETE",
      schema: revokeOthersResponseSchema,
      token,
    });
    return {
      ok: true,
      message: `Sebanyak ${res.data.revoked_count} sesi di perangkat lain telah diakhiri.`,
      data: res.data,
    };
  });
}
