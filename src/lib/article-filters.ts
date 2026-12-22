import type { AdminArticleFilters, PublicArticleFilters } from "@/types/article";

export type ArticleSearchParams = Record<string, string | string[] | undefined>;

function first(value: ArticleSearchParams[string]) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

export function publicArticleFilters(params: ArticleSearchParams): PublicArticleFilters {
  const page = Number(first(params.page));
  return {
    q: first(params.q),
    category: first(params.category),
    location: first(params.location),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    perPage: 10,
  };
}

export function adminArticleFilters(params: ArticleSearchParams): AdminArticleFilters {
  const status = first(params.status);
  return {
    ...publicArticleFilters(params),
    status: status === "draft" || status === "published" ? status : undefined,
    sort: first(params.sort) === "most_clicked" ? "most_clicked" : "latest",
  };
}
