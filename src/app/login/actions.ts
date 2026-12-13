"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionFailure } from "@/lib/api/action-result";
import { apiFetch } from "@/lib/api/client";
import {
  homePathForRole,
  LOGIN_FAILED_MESSAGE,
  loginErrorMessage,
  loginResponseSchema,
  loginSchema,
} from "@/lib/auth/schemas";
import { setToken } from "@/lib/auth/session";

/** Sukses → redirect (tidak kembali). Gagal → satu pesan umum tanpa fieldErrors. */
export async function login(values: unknown): Promise<ActionFailure> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: LOGIN_FAILED_MESSAGE };

  const userAgent = (await headers()).get("user-agent");
  let home: "/admin" | "/super-admin";
  try {
    const res = await apiFetch({
      path: "/v1/auth/login",
      method: "POST",
      schema: loginResponseSchema,
      body: {
        username: parsed.data.username,
        password: parsed.data.password,
        device_name: userAgent?.slice(0, 120) || "Gempolin Web",
      },
    });
    if (!res.data.user.is_active) {
      // Token sudah terbit di backend: cabut agar tidak tertinggal sebagai sesi aktif.
      await apiFetch({
        path: "/v1/auth/logout",
        method: "POST",
        schema: z.unknown(),
        token: res.data.token,
      }).catch(() => undefined);
      return { ok: false, message: LOGIN_FAILED_MESSAGE };
    }
    await setToken(res.data.token);
    home = homePathForRole(res.data.user.role);
  } catch (error) {
    return { ok: false, message: loginErrorMessage(error) };
  }
  redirect(home);
}
