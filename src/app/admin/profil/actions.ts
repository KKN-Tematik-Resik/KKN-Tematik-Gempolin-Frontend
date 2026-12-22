"use server";

import { redirect } from "next/navigation";
import { toActionError, type ActionResult } from "@/lib/api/action-result";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";
import { getToken } from "@/lib/auth/session";
import { putAdminPassword } from "@/lib/profil-api";
import { changePasswordSchema } from "./components/schema";

const SESSION_EXPIRED_PATH = "/login?expired=1";

const PASSWORD_FIELD_MESSAGES = {
  current_password: "Kata sandi saat ini tidak sesuai.",
  new_password: "Kata sandi baru belum memenuhi syarat keamanan.",
  new_password_confirmation: "Konfirmasi kata sandi tidak cocok dengan kata sandi baru.",
};

// Server Action bisa dipanggil langsung, jadi input divalidasi ulang dan token diperiksa di sini.
export async function changeAdminPassword(
  values: unknown,
): Promise<ActionResult<{ other_sessions_terminated: boolean }>> {
  const parsed = changePasswordSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: getApiErrorMessage(new ApiError("http", 422, "")) };
  const token = await getToken();
  if (!token) redirect(SESSION_EXPIRED_PATH);
  try {
    const data = await putAdminPassword(parsed.data, token);
    const note = data.other_sessions_terminated ? " Seluruh sesi di perangkat lain telah diakhiri." : "";
    return { ok: true, message: `Kata sandi berhasil diperbarui.${note}`, data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toActionError(error, PASSWORD_FIELD_MESSAGES);
  }
}
