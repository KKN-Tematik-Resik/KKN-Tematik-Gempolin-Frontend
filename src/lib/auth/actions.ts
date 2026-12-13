"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { clearToken, getToken } from "@/lib/auth/session";

export async function logout(): Promise<void> {
  const token = await getToken();
  if (token) {
    try {
      await apiFetch({
        path: "/v1/auth/logout",
        method: "POST",
        schema: z.unknown(),
        token,
      });
    } catch {
      // Token mungkin sudah kedaluwarsa; cookie tetap dihapus di bawah.
    }
  }
  await clearToken();
  redirect("/login");
}
