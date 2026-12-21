"use client";

import ArticleCoverPlaceholder from "@/components/shared/article-cover-placeholder";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CopyIcon,
  MapIcon,
  ShareIcon,
} from "@/icons";
import { useDynamicTranslations } from "@/lib/dynamic-translate";
import type { PublicArticleDetail } from "@/types/article";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, useState } from "react";
import { recordArticleShare } from "../actions";

interface ArticleDetailClientProps {
  article: PublicArticleDetail;
}

export default function ArticleDetailClient({
  article,
}: ArticleDetailClientProps) {
  const locale = useLocale();
  const t = useTranslations("public.articles");
  const [showCopyFallback, setShowCopyFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const dynamicTexts = useMemo(
    () => [
      article.title,
      article.location,
      article.publishedAtWib,
      article.category,
      ...article.content,
    ],
    [
      article.title,
      article.location,
      article.publishedAtWib,
      article.category,
      article.content,
    ],
  );
  const tr = useDynamicTranslations(dynamicTexts, locale);
  const translatedTitle = tr(article.title);

  const images = useMemo(() => {
    const merged = [article.coverImageUrl, ...article.galleryImages];
    return Array.from(new Set(merged));
  }, [article.coverImageUrl, article.galleryImages]);

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex];
  const hasMultipleImages = images.length > 1;

  // Pencatatan anonim (BR-14); kegagalannya tidak boleh mengganggu pembaca.
  const recordShare = () => {
    recordArticleShare(article.slug).catch(() => {});
  };

  const getShareUrl = () => {
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return `/aktivitas/${article.slug}`;
  };

  // UC-28: Tombol Bagikan dengan dukungan menu berbagi perangkat & fallback Salin Tautan
  const handleShare = async () => {
    const url = getShareUrl();

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt ?? undefined,
          url,
        });
        recordShare();
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    setCopied(false);
    setShowCopyFallback((prev) => !prev);
  };

  const handleCopyLink = async () => {
    const url = getShareUrl();
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tempInput = document.createElement("input");
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      recordShare();
    } catch {
      setCopied(false);
    }
  };

  const handlePrevImage = () => {
    setActiveIndex((prev) => (prev <= 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setActiveIndex((prev) => (prev >= images.length - 1 ? 0 : prev + 1));
  };

  return (
    <article data-no-translate="true" className="mx-auto max-w-3xl space-y-6">
      {/* Baris Navigasi Kembali & Tombol Bagikan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/aktivitas"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400"
        >
          <ArrowLeftIcon className="size-4" />
          <span>{t("backToList")}</span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-800 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-brand-700 dark:hover:bg-gray-700"
        >
          <ShareIcon className="size-4 text-brand-600 dark:text-brand-400" />
          <span>{t("share")}</span>
        </button>
      </div>

      {/* Fallback Salin Tautan (UC-28 Skenario Alternatif) */}
      {showCopyFallback && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-900">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t("linkLabel")}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-gray-800 dark:text-gray-200">
              {getShareUrl()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600"
            >
              {copied ? (
                <>
                  <CheckIcon className="size-3.5" />
                  <span>{t("linkCopied")}</span>
                </>
              ) : (
                <>
                  <CopyIcon className="size-3.5" />
                  <span>{t("copyLink")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Konten Utama Artikel */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        {/* Hero Gambar + Carousel */}
        <div className="relative aspect-video w-full bg-gray-100 dark:bg-gray-800">
          {activeImage ? (
            <Image
              src={activeImage}
              alt={`${translatedTitle} (${safeIndex + 1} / ${images.length})`}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              unoptimized
              className="object-cover"
            />
          ) : <ArticleCoverPlaceholder />}

          {hasMultipleImages && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Gambar sebelumnya"
                className="absolute start-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-gray-900/65 text-white transition hover:bg-gray-900/85 focus-visible:outline-2 focus-visible:outline-white"
              >
                <ChevronLeftIcon className="size-5" />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Gambar berikutnya"
                className="absolute end-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-gray-900/65 text-white transition hover:bg-gray-900/85 focus-visible:outline-2 focus-visible:outline-white"
              >
                <ChevronRightIcon className="size-5" />
              </button>
              <span className="absolute end-3 bottom-3 rounded-full bg-gray-900/70 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
                {safeIndex + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        {/* Strip Thumbnail Horizontal */}
        {hasMultipleImages && (
          <div
            aria-label="Daftar gambar aktivitas"
            className="flex gap-2.5 overflow-x-auto border-b border-gray-100 bg-gray-50/70 px-5 py-3 sm:px-8 dark:border-gray-800 dark:bg-gray-800/40"
          >
            {images.map((imgSrc, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`${article.id}-thumb-${imgSrc}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat gambar ${idx + 1}`}
                  aria-pressed={isActive}
                  className={`relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg transition ${
                    isActive
                      ? "ring-2 ring-brand-600 ring-offset-2 ring-offset-white dark:ring-brand-400 dark:ring-offset-gray-900"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  {imgSrc ? (
                    <Image
                      src={imgSrc}
                      alt={`${translatedTitle} - Thumbnail ${idx + 1}`}
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : <ArticleCoverPlaceholder compact />}
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-5 p-5 sm:p-8">
          <div className="space-y-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <Badge variant="light" color="primary" size="sm">
              {tr(article.category)}
            </Badge>

            <h1 className="text-2xl font-bold leading-snug tracking-tight text-gray-900 sm:text-3xl dark:text-white">
              {translatedTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700 dark:text-gray-300">
                <MapIcon className="size-4 text-brand-600 dark:text-brand-400" />
                <span>{tr(article.location)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="size-4 text-gray-400" />
                <span>{tr(article.publishedAtWib)}</span>
              </span>
            </div>
          </div>

          <div className="space-y-4 text-base leading-relaxed text-gray-700 dark:text-gray-300">
            {article.content.map((paragraph, idx) => (
              <p key={`${article.id}-p-${idx}`}>{tr(paragraph)}</p>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
