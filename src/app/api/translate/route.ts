import {
  parseGoogleTranslatePayload,
  translatePublicText,
} from "@/lib/public-translator";
import { NextResponse } from "next/server";
import { z } from "zod";

const TranslateRequestSchema = z.object({
  texts: z.array(z.string().max(4000)).min(1).max(60),
  target: z.enum(["id", "en"]).default("en"),
});

const MAX_CACHE_ENTRIES = 500;
const serverCache = new Map<string, string>();

function setBoundedCache(key: string, value: string): void {
  if (serverCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = serverCache.keys().next().value;
    if (firstKey) serverCache.delete(firstKey);
  }
  serverCache.set(key, value);
}

async function translateSingleToEn(text: string): Promise<{
  text: string;
  usedFallback: boolean;
}> {
  const trimmed = text.trim();
  if (!trimmed) return { text, usedFallback: false };

  const local = translatePublicText(text);
  if (local !== text) return { text: local, usedFallback: false };

  const cacheKey = `en:${trimmed}`;
  const cached = serverCache.get(cacheKey);
  if (cached) return { text: cached, usedFallback: false };

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0",
      },
    });
    if (!res.ok) {
      return { text: local, usedFallback: true };
    }
    const data: unknown = await res.json();
    const translated = parseGoogleTranslatePayload(data, local);
    setBoundedCache(cacheKey, translated);
    return { text: translated, usedFallback: false };
  } catch {
    return { text: local, usedFallback: true };
  }
}

const CONCURRENCY = 4;

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 },
    );
  }

  const parsed = TranslateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter translasi tidak valid." },
      { status: 400 },
    );
  }

  const { texts, target } = parsed.data;
  const uniqueTexts = Array.from(new Set(texts));
  const translations: Record<string, string> = {};

  if (target === "id") {
    for (const item of uniqueTexts) {
      translations[item] = item;
    }
    return NextResponse.json({ translations, fallback: false });
  }

  let fallback = false;
  for (let i = 0; i < uniqueTexts.length; i += CONCURRENCY) {
    const batch = uniqueTexts.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (item) => {
        const res = await translateSingleToEn(item);
        if (res.usedFallback) fallback = true;
        return [item, res.text] as const;
      }),
    );
    for (const [original, translated] of results) {
      translations[original] = translated;
    }
  }

  return NextResponse.json({ translations, fallback });
}
