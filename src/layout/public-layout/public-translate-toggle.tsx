"use client";

import { persistLocaleCookie } from "@/i18n/languages";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { GlobeIcon } from "@/icons";
import {
  attachDomTranslator,
  createTranslatorCache,
  type DomLang,
} from "@/lib/dom-translator";
import { translatePublicText } from "@/lib/public-translator";
import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";

export default function PublicTranslateToggle() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const cacheRef = useRef(createTranslatorCache());
  const lang: DomLang = locale === "en" ? "en" : "id";

  useEffect(() => {
    const root = document.body;
    if (!root) return;
    return attachDomTranslator(root, lang, translatePublicText, cacheRef.current);
  }, [lang]);

  const handleToggle = (nextLang: DomLang) => {
    if (nextLang === lang) return;
    persistLocaleCookie(nextLang);
    router.refresh();
  };

  return (
    <div
      data-no-translate="true"
      aria-label="Pilih bahasa halaman publik"
      className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800"
    >
      <GlobeIcon className="ms-1.5 size-3.5 text-gray-500 dark:text-gray-400" />
      <button
        type="button"
        onClick={() => handleToggle("id")}
        aria-pressed={lang === "id"}
        className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
          lang === "id"
            ? "bg-white text-gray-900 shadow-2xs dark:bg-gray-700 dark:text-white"
            : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        }`}
      >
        ID
      </button>
      <button
        type="button"
        onClick={() => handleToggle("en")}
        aria-pressed={lang === "en"}
        className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
          lang === "en"
            ? "bg-white text-gray-900 shadow-2xs dark:bg-gray-700 dark:text-white"
            : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        }`}
      >
        EN
      </button>
    </div>
  );
}
