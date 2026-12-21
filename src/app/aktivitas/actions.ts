"use server";

import { sharePublicArticle } from "@/lib/article-api";

/** Catat satu aksi bagikan secara anonim (BR-14): hanya slug yang dikirim, tidak ada angka yang dikembalikan. */
export async function recordArticleShare(slug: unknown): Promise<void> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,255}$/i.test(slug)) return;
  await sharePublicArticle(slug).catch(() => {});
}
