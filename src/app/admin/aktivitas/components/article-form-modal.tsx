"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UploadIcon, XIcon } from "@/icons";
import type { ActionResult } from "@/lib/api/action-result";
import { articleImageSchema, MAX_ARTICLE_GALLERY_IMAGES } from "@/lib/api/article-schemas";
import type { ArticleFormValues, ArticleRecordDetail } from "@/types/article";
import { cn } from "@/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { articleEditSchema, articleFormFields, articleFormSchema, type ArticleFormData } from "./article-schema";

interface ArticleFormModalProps {
  categories: string[];
  mode: "create" | "edit";
  articleData: ArticleRecordDetail | null;
  onClose: () => void;
  onSave: (values: ArticleFormValues, id?: number) => Promise<ActionResult>;
}

const CATEGORIES = [
  "Edukasi",
  "Kegiatan Warga",
  "Pengumuman",
  "Inovasi",
];

const DEMO_COVER_IMAGE = "/images/cards/card-01.png";
const DEFAULT_AUTHOR_NAME = "Admin Kelurahan Gempolsari";

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca gambar"));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca gambar"));
    reader.readAsDataURL(file);
  });
}

export default function ArticleFormModal({
  categories: categoryOptions,
  mode,
  articleData,
  onClose,
  onSave,
}: ArticleFormModalProps) {
  const t = useTranslations("adminArticles");
  const isEdit = mode === "edit";
  const formBody = useRef<HTMLDivElement>(null);

  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  // Pratinjau data URL → berkas asli yang dikirim; gambar lama dari server tidak ada di sini.
  const filesRef = useRef(new Map<string, File>());
  const categories = Array.from(
    new Set([...categoryOptions, ...CATEGORIES, ...(articleData ? [articleData.category] : [])]),
  );

  // Modal dipasang ulang setiap dibuka, jadi defaultValues cukup dihitung sekali.
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ArticleFormData>({
    resolver: zodResolver(isEdit ? articleEditSchema : articleFormSchema),
    shouldFocusError: false,
    defaultValues:
      isEdit && articleData
        ? {
            authorName: articleData.authorName,
            status: articleData.status,
            title: articleData.title,
            subtitle: articleData.subtitle ?? "",
            category: articleData.category,
            location: articleData.location,
            excerpt: articleData.excerpt ?? "",
            content: articleData.content.join("\n\n"),
            coverImage: articleData.coverImageUrl ?? "",
            galleryImages: articleData.galleryImages,
          }
        : {
            authorName: DEFAULT_AUTHOR_NAME,
            status: "published",
            title: "",
            subtitle: "",
            category: "Kegiatan Warga",
            location: "Kelurahan Gempolsari",
            excerpt: "",
            content: "",
            coverImage: "",
            galleryImages: [],
          },
  });
  const status = useWatch({ control, name: "status" });
  const coverImage = useWatch({ control, name: "coverImage" });
  const galleryImages = useWatch({ control, name: "galleryImages" });

  function fieldProps(name: keyof ArticleFormData) {
    return {
      ...register(name),
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `error-${name}` : undefined,
    };
  }

  const setCoverImage = (value: string) =>
    setValue("coverImage", value, { shouldValidate: true });

  async function handleCoverFile(file: File | undefined) {
    if (!file) return;
    const checked = articleImageSchema.safeParse(file);
    if (!checked.success) {
      setError("coverImage", { message: checked.error.issues[0].message });
      return;
    }
    const dataUrl = await readImageAsDataUrl(file);
    filesRef.current.set(dataUrl, file);
    setCoverImage(dataUrl);
  }

  async function handleDemoCover() {
    const blob = await (await fetch(DEMO_COVER_IMAGE)).blob();
    await handleCoverFile(new File([blob], "contoh-sampul.png", { type: blob.type }));
  }

  async function handleGalleryFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    clearErrors("galleryImages");
    const files = Array.from(fileList);
    for (const file of files) {
      const checked = articleImageSchema.safeParse(file);
      if (!checked.success) {
        setError("galleryImages", { message: checked.error.issues[0].message });
        return;
      }
    }
    const urls = await Promise.all(files.map(readImageAsDataUrl));
    urls.forEach((url, i) => filesRef.current.set(url, files[i]));
    // getValues: daftar terbaru setelah await, bukan snapshot render.
    const merged = [...getValues("galleryImages")];
    for (const u of urls) {
      if (!merged.includes(u)) merged.push(u);
    }
    if (merged.filter((u) => filesRef.current.has(u)).length > MAX_ARTICLE_GALLERY_IMAGES) {
      setError("galleryImages", {
        message: `Gambar dokumentasi maksimal ${MAX_ARTICLE_GALLERY_IMAGES} berkas.`,
      });
      return;
    }
    setValue("galleryImages", merged);
  }

  function handleRemoveGalleryImage(targetPath: string) {
    setValue(
      "galleryImages",
      getValues("galleryImages").filter((item) => item !== targetPath),
    );
  }

  function showFirstError() {
    requestAnimationFrame(() => {
      const body = formBody.current;
      body?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus({ preventScroll: true });
      body?.querySelector('[role="alert"]')?.scrollIntoView({ block: "center" });
    });
  }

  async function submitArticle(values: ArticleFormData) {
    const files = filesRef.current;
    const result = await onSave(
      {
        ...values,
        coverImage: files.get(values.coverImage),
        galleryImages: values.galleryImages.flatMap((url) => files.get(url) ?? []),
      },
      isEdit && articleData ? articleData.id : undefined,
    );
    if (result.ok) {
      onClose();
      return;
    }
    const otherMessages = [result.message];
    for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
      const field = articleFormFields[key];
      if (!field) {
        otherMessages.push(message);
        continue;
      }
      setError(field, { type: "server", message });
    }
    setError("root", { message: otherMessages.join(" ") });
    showFirstError();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-clip p-0 sm:max-w-2xl">
        {/* Header Modal Tetap */}
        <DialogHeader className="shrink-0 border-b border-gray-100 px-6 py-4 pe-12 dark:border-gray-800">
          <DialogTitle>
            {isEdit ? "Ubah Aktivitas" : "Tambah Aktivitas"}
          </DialogTitle>
          <DialogDescription>
            {isEdit ? t("editHint") : t("createHint")}
          </DialogDescription>
        </DialogHeader>

        {/* Body Form Scrollable */}
        <div ref={formBody} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <Field>
            <Label htmlFor="aktivitas-title">Judul</Label>
            <Input
              id="aktivitas-title"
              {...fieldProps("title")}
              placeholder="Contoh: Kerja Bakti Pemilahan Sampah RW 04"
            />
            <FieldError id="error-title" errors={[errors.title]} />
          </Field>

          <Field>
            <Label htmlFor="aktivitas-subtitle">Sub Judul</Label>
            <Input
              id="aktivitas-subtitle"
              {...fieldProps("subtitle")}
              placeholder="Contoh: Kolaborasi warga memilah sampah organik dan non-organik"
            />
            <FieldError id="error-subtitle" errors={[errors.subtitle]} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <Label htmlFor="aktivitas-category">Kategori</Label>
              <select
                id="aktivitas-category"
                {...fieldProps("category")}
                className="h-10.5 w-full rounded-lg border border-gray-300 bg-white ps-3 pe-9 text-sm text-gray-800 shadow-theme-xs outline-hidden focus:border-brand-300 focus:ring-3 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <FieldError id="error-category" errors={[errors.category]} />
            </Field>

            <Field>
              <Label htmlFor="aktivitas-location">Lokasi</Label>
              <Input
                id="aktivitas-location"
                {...fieldProps("location")}
                placeholder="Contoh: RW 04 · Kelurahan Gempolsari"
              />
              <FieldError id="error-location" errors={[errors.location]} />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <Label htmlFor="aktivitas-author">{t("author")}</Label>
              <Input id="aktivitas-author" aria-required="true" {...fieldProps("authorName")} />
              <FieldError id="error-authorName" errors={[errors.authorName]} />
            </Field>
            <Field>
              <Label htmlFor="aktivitas-status">{t("status")}</Label>
              <select
                id="aktivitas-status"
                {...fieldProps("status")}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white ps-3 pe-9 text-sm text-gray-800 shadow-theme-xs outline-hidden focus:border-brand-300 focus:ring-3 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              >
                <option value="draft">{t("draft")}</option>
                <option value="published">{t("published")}</option>
              </select>
              <FieldError id="error-status" errors={[errors.status]} />
            </Field>
          </div>

          <Field>
            <Label htmlFor="aktivitas-excerpt">Ringkasan Singkat</Label>
            <Textarea
              id="aktivitas-excerpt"
              rows={2}
              {...fieldProps("excerpt")}
              placeholder="Ringkasan singkat yang muncul pada daftar aktivitas publik..."
            />
            <FieldError id="error-excerpt" errors={[errors.excerpt]} />
          </Field>

          <Field>
            <Label htmlFor="aktivitas-content">Isi Lengkap Aktivitas</Label>
            <Textarea
              id="aktivitas-content"
              rows={4}
              {...fieldProps("content")}
              placeholder="Tulis isi lengkap aktivitas. Pisahkan paragraf dengan Enter."
            />
            <FieldError id="error-content" errors={[errors.content]} />
          </Field>

          {/* Dropzone Upload Gambar Sampul Utama */}
          <div className="space-y-2">
            <Label htmlFor="aktivitas-cover-upload">Gambar Sampul Utama</Label>
            {coverImage ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                <Image
                  src={coverImage}
                  alt="Preview gambar sampul"
                  fill
                  sizes="(max-width: 640px) 100vw, 600px"
                  unoptimized
                  className="object-cover"
                />
                <div className="absolute end-3 top-3 flex items-center gap-2">
                  <label
                    htmlFor="aktivitas-cover-upload"
                    className="cursor-pointer rounded-lg bg-gray-900/75 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-gray-900"
                  >
                    Ganti Gambar
                  </label>
                  {coverImage.startsWith("data:") ? (
                    <button
                      type="button"
                      onClick={() => setCoverImage(articleData?.coverImageUrl ?? "")}
                      aria-label="Hapus gambar sampul"
                      className="flex size-7 items-center justify-center rounded-lg bg-gray-900/75 text-white transition hover:bg-red-600"
                    >
                      <XIcon className="size-4" />
                    </button>
                  ) : null}
                </div>
                <input
                  id="aktivitas-cover-upload"
                  aria-invalid={Boolean(errors.coverImage)}
                  aria-describedby={errors.coverImage ? "error-coverImage" : undefined}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => void handleCoverFile(e.target.files?.[0])}
                />
              </div>
            ) : (
              <label
                htmlFor="aktivitas-cover-upload"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingCover(true);
                }}
                onDragLeave={() => setIsDraggingCover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingCover(false);
                  void handleCoverFile(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
                  isDraggingCover
                    ? "border-brand-500 bg-brand-50/50 dark:border-brand-400 dark:bg-brand-950/20"
                    : "border-gray-300 bg-gray-50/50 hover:border-brand-500 hover:bg-brand-50/30 dark:border-gray-700 dark:bg-white/[0.02] dark:hover:border-brand-500/50",
                )}
              >
                <input
                  id="aktivitas-cover-upload"
                  aria-invalid={Boolean(errors.coverImage)}
                  aria-describedby={errors.coverImage ? "error-coverImage" : undefined}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => void handleCoverFile(e.target.files?.[0])}
                />
                <div className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition-transform group-hover:scale-105 dark:bg-brand-950/40 dark:text-brand-400">
                  <UploadIcon className="size-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                  Pilih gambar sampul atau seret ke sini
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Format: PNG, JPG, atau WebP
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    void handleDemoCover();
                  }}
                  className="mt-2.5 text-xs font-medium text-brand-600 underline hover:text-brand-700 dark:text-brand-400"
                >
                  Gunakan contoh gambar
                </button>
              </label>
            )}
            <FieldError id="error-coverImage" errors={[errors.coverImage]} />
          </div>

          {/* Dropzone Upload Gambar Dokumentasi Tambahan */}
          <div className="space-y-2.5">
            <Label htmlFor="aktivitas-gallery-upload">
              Gambar Dokumentasi Tambahan (Opsional)
            </Label>
            <label
              htmlFor="aktivitas-gallery-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingGallery(true);
              }}
              onDragLeave={() => setIsDraggingGallery(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingGallery(false);
                void handleGalleryFiles(e.dataTransfer.files);
              }}
              className={cn(
                "group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors",
                isDraggingGallery
                  ? "border-brand-500 bg-brand-50/50 dark:border-brand-400 dark:bg-brand-950/20"
                  : "border-gray-300 bg-gray-50/50 hover:border-brand-500 hover:bg-brand-50/30 dark:border-gray-700 dark:bg-white/[0.02] dark:hover:border-brand-500/50",
              )}
            >
              <input
                id="aktivitas-gallery-upload"
                aria-invalid={Boolean(errors.galleryImages)}
                aria-describedby={errors.galleryImages ? "error-galleryImages" : undefined}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => void handleGalleryFiles(e.target.files)}
              />
              <div className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition-transform group-hover:scale-105 dark:bg-brand-950/40 dark:text-brand-400">
                <UploadIcon className="size-5" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-gray-800 dark:text-white/90">
                Unggah beberapa gambar dokumentasi atau seret ke sini
              </p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Bisa pilih lebih dari satu gambar (PNG, JPG, WebP)
              </p>
            </label>
            <FieldError id="error-galleryImages" errors={[errors.galleryImages]} />

            {galleryImages.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {galleryImages.map((imgPath) => (
                  <div
                    key={imgPath}
                    className="relative h-14 w-24 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <Image
                      src={imgPath}
                      alt="Dokumentasi tambahan"
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                    {/* API belum bisa menghapus satu gambar yang sudah tersimpan */}
                    {imgPath.startsWith("data:") ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryImage(imgPath)}
                        aria-label="Hapus gambar dokumentasi"
                        className="absolute end-1 top-1 flex size-5 items-center justify-center rounded-full bg-gray-900/75 text-white hover:bg-red-600"
                      >
                        <XIcon className="size-3" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {errors.root ? (
          <p role="alert" className="shrink-0 px-6 py-3 text-sm text-red-600 dark:text-red-400">
            {errors.root.message}
          </p>
        ) : null}

        {/* Footer Modal Tetap (Tidak Ikut Scrolling, bebas negative margin bawaan DialogFooter) */}
        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-900/60">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="button" onClick={() => void handleSubmit(submitArticle, showFirstError)()} disabled={isSubmitting}>
            {isSubmitting ? t("saving") : isEdit ? t("save") : status === "draft" ? t("saveDraft") : t("publish")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
