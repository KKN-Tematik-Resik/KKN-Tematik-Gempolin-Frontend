"use client";

import { usePathname, useRouter, useSearchParams } from "@/i18n/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";

export function useArticleFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useOptimistic(searchParams.toString());
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    function cancelSearch() {
      clearTimeout(timer.current);
      setDraft(null);
    }
    window.addEventListener("popstate", cancelSearch);
    return () => {
      window.removeEventListener("popstate", cancelSearch);
      clearTimeout(timer.current);
    };
  }, []);

  const params = new URLSearchParams(query);
  const search = draft ?? params.get("q") ?? "";

  function navigate(next: URLSearchParams, replace = false) {
    clearTimeout(timer.current);
    const value = next.toString();
    const url = value ? `${pathname}?${value}` : pathname;
    startTransition(() => {
      setDraft(null);
      setQuery(value);
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }

  function change(key: "category" | "location" | "status" | "sort" | "page" | "q", value: string) {
    const next = new URLSearchParams(query);
    next.delete("page");
    // Sertakan teks terbaru bila filter berubah sebelum jeda pencarian selesai.
    if (draft !== null) {
      if (draft.trim()) next.set("q", draft.trim());
      else next.delete("q");
    }
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(next, key === "q");
  }

  function setSearch(value: string) {
    setDraft(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => change("q", value.trim() ? value : ""), 300);
  }

  return {
    search,
    setSearch,
    category: params.get("category")?.trim() ?? "",
    location: params.get("location")?.trim() ?? "",
    status: params.get("status") ?? "",
    sort: params.get("sort") ?? "latest",
    change,
    reset: () => navigate(new URLSearchParams()),
    setPage: (page: number) => change("page", page > 1 ? String(page) : ""),
    isPending,
  };
}
