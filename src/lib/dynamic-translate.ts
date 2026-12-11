"use client";

import { translatePublicText } from "@/lib/public-translator";
import { useCallback, useEffect, useMemo, useState } from "react";

const clientCache = new Map<string, string>();
const STORAGE_PREFIX = "gempolin_tr_en:";

function readCachedEn(text: string): string | undefined {
  const mem = clientCache.get(text);
  if (mem) return mem;
  if (typeof window === "undefined") return undefined;
  try {
    const stored = window.sessionStorage.getItem(`${STORAGE_PREFIX}${text}`);
    if (stored) {
      clientCache.set(text, stored);
      return stored;
    }
  } catch {
    // Abaikan jika storage diblokir
  }
  return undefined;
}

function writeCachedEn(text: string, translated: string): void {
  clientCache.set(text, translated);
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${text}`, translated);
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
}

export function getImmediateTranslation(text: string, locale: string): string {
  if (locale !== "en" || !text.trim()) return text;
  const cached = readCachedEn(text);
  if (cached) return cached;
  return translatePublicText(text);
}

// Hook untuk menerjemahkan konten dinamis (judul, ringkasan, isi artikel) saat locale === "en"
export function useDynamicTranslations(
  texts: string[],
  locale: string,
): (text: string) => string {
  const [resolved, setResolved] = useState<Record<string, string>>({});

  const uniquePending = useMemo(() => {
    if (locale !== "en") return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of texts) {
      const trimmed = raw.trim();
      if (!trimmed || seen.has(raw)) continue;
      seen.add(raw);
      if (readCachedEn(raw)) continue;
      if (translatePublicText(raw) !== raw) continue;
      list.push(raw);
    }
    return list;
  }, [texts, locale]);

  useEffect(() => {
    if (locale !== "en" || uniquePending.length === 0) return;

    const controller = new AbortController();

    const run = async () => {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texts: uniquePending, target: "en" }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (
          typeof data !== "object" ||
          data === null ||
          !("translations" in data) ||
          typeof data.translations !== "object" ||
          data.translations === null
        ) {
          return;
        }
        const incoming = data.translations as Record<string, unknown>;
        const nextEntries: Record<string, string> = {};
        for (const [src, dst] of Object.entries(incoming)) {
          if (typeof dst === "string" && dst.trim()) {
            writeCachedEn(src, dst);
            nextEntries[src] = dst;
          }
        }
        if (!controller.signal.aborted && Object.keys(nextEntries).length > 0) {
          setResolved((prev) => ({ ...prev, ...nextEntries }));
        }
      } catch {
        // Fallback diam-diam ke kamus lokal / teks asli
      }
    };

    void run();
    return () => controller.abort();
  }, [uniquePending, locale]);

  return useCallback(
    (text: string): string => {
      if (locale !== "en" || !text.trim()) return text;
      return resolved[text] ?? getImmediateTranslation(text, locale);
    },
    [locale, resolved],
  );
}
