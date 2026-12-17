import { redirect } from "next/navigation";
import { cache } from "react";
import { ApiError, apiFetch } from "@/lib/api/client";
import { homePathForRole, meResponseSchema, type SessionUser } from "@/lib/auth/schemas";
import { getToken } from "@/lib/auth/session";

const EXPIRED_PATH = "/login?expired=1";

/** Dideduplikasi per request (layout + page memanggilnya tanpa request ganda ke /auth/me). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = await getToken();
  if (!token) return null;
  try {
    const res = await apiFetch({ path: "/v1/auth/me", schema: meResponseSchema, token });
    return res.data.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

export async function requireUser(
  role: "admin" | "superadmin",
): Promise<{ user: SessionUser; token: string }> {
  const [user, token] = await Promise.all([getCurrentUser(), getToken()]);
  if (!user || !token) redirect(EXPIRED_PATH);
  if (user.role !== role) redirect(homePathForRole(user.role));
  return { user, token };
}

export async function requireToken(): Promise<string> {
  const token = await getToken();
  if (!token) redirect("/login");
  return token;
}

/** Token ditolak backend di tengah sesi → kembali ke login dengan banner sesi berakhir. */
export async function withAuthRedirect<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(EXPIRED_PATH);
    throw error;
  }
}
