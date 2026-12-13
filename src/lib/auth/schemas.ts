import { z } from "zod";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";

// Login hanya cek "wajib diisi": tidak ada aturan panjang/format yang memberi petunjuk tentang kredensial.
export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});
export type LoginFormData = z.infer<typeof loginSchema>;

export const LOGIN_FAILED_MESSAGE = "Username atau kata sandi salah.";

/** Backend membatasi device_name maksimal 100 karakter; lebih dari itu login ditolak (422). */
export function deviceName(userAgent: string | null): string {
  return userAgent?.slice(0, 100) || "Gempolin Web";
}

/** Kredensial salah dalam bentuk apa pun → satu pesan yang sama (tanpa membocorkan field mana yang salah). */
export function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError && [401, 403, 422].includes(error.status)) {
    return LOGIN_FAILED_MESSAGE;
  }
  return getApiErrorMessage(error);
}

export const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  username: z.string(),
  email: z.string().nullable(),
  role: z.string(),
  is_active: z.boolean(),
});
export type SessionUser = z.infer<typeof userSchema>;

export const loginResponseSchema = z.object({
  data: z.object({ token: z.string(), user: userSchema }),
});

export const meResponseSchema = z.object({
  data: z.object({ user: userSchema }),
});

export function homePathForRole(role: string): "/admin" | "/super-admin" {
  return role === "superadmin" ? "/super-admin" : "/admin";
}
