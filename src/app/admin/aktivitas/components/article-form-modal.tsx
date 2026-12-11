"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UploadIcon, XIcon } from "@/icons";
import type {
  ArticleCategory,
  ArticleFormValues,
  ArticleRecord,
} from "@/types/article";
import { cn } from "@/utils";
import Image from "next/image";
import { useEffect, useState } from "react";

interface ArticleFormModalProps {
  mode: "create" | "edit";
  articleData: ArticleRecord | null;
  onClose: () => void;
  onSave: (values: ArticleFormValues, id?: string) => void;
}

const CATEGORIES: ArticleCategory[] = [
  "Edukasi",
  "Kegiatan Warga",
  "Pengumuman",
  "Inovasi",
];

const DEMO_COVER_IMAGE = "/images/cards/card-01.png";

interface FormErrors {
  title?: string;
  subtitle?: string;
  location?: string;
  excerpt?: string;
  content?: string;
  coverImage?: string;
}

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
  mode,
  articleData,
  onClose,
  onSave,
}: ArticleFormModalProps) {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<ArticleCategory>("Kegiatan Warga");
  const [location, setLocation] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [contentText, setContentText] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (isEdit && articleData) {
      setTitle(articleData.title);
      setSubtitle(articleData.subtitle);
      setCategory(articleData.category);
      setLocation(articleData.location);
      setExcerpt(articleData.excerpt);
      setContentText(articleData.content.join("\n\n"));
      setCoverImage(articleData.coverImage);
      setGalleryImages(articleData.galleryImages ?? []);
    } else {
      setTitle("");
      setSubtitle("");
      setCategory("Kegiatan Warga");
      setLocation("Kelurahan Gempolsari");
      setExcerpt("");
      setContentText("");
      setCoverImage("");
      setGalleryImages([]);
    }
    setIsDraggingCover(false);
    setIsDraggingGallery(false);
    setErrors({});
  }, [isEdit, articleData]);

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    if (!title.trim()) nextErrors.title = "Judul aktivitas wajib diisi.";
    if (!subtitle.trim())
      nextErrors.subtitle = "Sub judul aktivitas wajib diisi.";
    if (!location.trim()) nextErrors.location = "Lokasi aktivitas wajib diisi.";
    if (!excerpt.trim()) nextErrors.excerpt = "Ringkasan singkat wajib diisi.";
    if (!contentText.trim()) nextErrors.content = "Isi aktivitas wajib diisi.";
    if (!coverImage.trim()) {
      nextErrors.coverImage = "Gambar sampul utama wajib diunggah.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleCoverFile(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const dataUrl = await readImageAsDataUrl(file);
    setCoverImage(dataUrl);
    setErrors((prev) => ({ ...prev, coverImage: undefined }));
  }

  async function handleGalleryFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const imageFiles = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (imageFiles.length === 0) return;
    const urls = await Promise.all(imageFiles.map(readImageAsDataUrl));
    setGalleryImages((prev) => {
      const merged = [...prev];
      for (const u of urls) {
        if (!merged.includes(u)) merged.push(u);
      }
      return merged;
    });
  }

  function handleRemoveGalleryImage(targetPath: string) {
    setGalleryImages((prev) => prev.filter((item) => item !== targetPath));
  }

  function handleSubmit() {
    if (!validate()) return;
    const paragraphs = contentText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    onSave(
      {
        title,
        subtitle,
        category,
        location,
        excerpt,
        content: paragraphs,
        coverImage,
        galleryImages,
      },
      isEdit && articleData ? articleData.id : undefined,
    );
    onClose();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {/* Header Modal Tetap */}
        <DialogHeader className="shrink-0 border-b border-gray-100 px-6 py-4 pe-12 dark:border-gray-800">
          <DialogTitle>
            {isEdit ? "Ubah Aktivitas" : "Tambah Aktivitas"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui konten aktivitas yang tampil di Portal Publik."
              : "Publikasikan aktivitas baru untuk masyarakat Kelurahan Gempolsari."}
          </DialogDescription>
        </DialogHeader>

        {/* Body Form Scrollable */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <Field>
            <Label htmlFor="aktivitas-title">Judul</Label>
            <Input
              id="aktivitas-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kerja Bakti Pemilahan Sampah RW 04"
            />
            {errors.title && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </Field>

          <Field>
            <Label htmlFor="aktivitas-subtitle">Sub Judul</Label>
            <Input
              id="aktivitas-subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Contoh: Kolaborasi warga memilah sampah organik dan non-organik"
            />
            {errors.subtitle && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.subtitle}
              </p>
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <Label htmlFor="aktivitas-category">Kategori</Label>
              <select
                id="aktivitas-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                className="h-10.5 w-full rounded-[10px] border border-gray-300 bg-white ps-3 pe-9 text-sm text-gray-800 shadow-theme-xs outline-hidden focus:border-brand-300 focus:ring-3 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>

            <Field>
              <Label htmlFor="aktivitas-location">Lokasi</Label>
              <Input
                id="aktivitas-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: RW 04 · Kelurahan Gempolsari"
              />
              {errors.location && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {errors.location}
                </p>
              )}
            </Field>
          </div>

          <Field>
            <Label htmlFor="aktivitas-excerpt">Ringkasan Singkat</Label>
            <Textarea
              id="aktivitas-excerpt"
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Ringkasan singkat yang muncul pada daftar aktivitas publik..."
            />
            {errors.excerpt && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.excerpt}
              </p>
            )}
          </Field>

          <Field>
            <Label htmlFor="aktivitas-content">Isi Lengkap Aktivitas</Label>
            <Textarea
              id="aktivitas-content"
              rows={4}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Tulis isi lengkap aktivitas. Pisahkan paragraf dengan Enter."
            />
            {errors.content && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.content}
              </p>
            )}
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
                  unoptimized={
                    coverImage.startsWith("data:") ||
                    coverImage.startsWith("blob:")
                  }
                  className="object-cover"
                />
                <div className="absolute end-3 top-3 flex items-center gap-2">
                  <label
                    htmlFor="aktivitas-cover-upload"
                    className="cursor-pointer rounded-lg bg-gray-900/75 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-gray-900"
                  >
                    Ganti Gambar
                  </label>
                  <button
                    type="button"
                    onClick={() => setCoverImage("")}
                    aria-label="Hapus gambar sampul"
                    className="flex size-7 items-center justify-center rounded-lg bg-gray-900/75 text-white transition hover:bg-red-600"
                  >
                    <XIcon className="size-4" />
                  </button>
                </div>
                <input
                  id="aktivitas-cover-upload"
                  type="file"
                  accept="image/*"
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
                  type="file"
                  accept="image/*"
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
                    setCoverImage(DEMO_COVER_IMAGE);
                    setErrors((prev) => ({ ...prev, coverImage: undefined }));
                  }}
                  className="mt-2.5 text-xs font-medium text-brand-600 underline hover:text-brand-700 dark:text-brand-400"
                >
                  Gunakan contoh gambar
                </button>
              </label>
            )}
            {errors.coverImage && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.coverImage}
              </p>
            )}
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
                type="file"
                accept="image/*"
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
                      unoptimized={
                        imgPath.startsWith("data:") ||
                        imgPath.startsWith("blob:")
                      }
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryImage(imgPath)}
                      aria-label="Hapus gambar dokumentasi"
                      className="absolute end-1 top-1 flex size-5 items-center justify-center rounded-full bg-gray-900/75 text-white hover:bg-red-600"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Modal Tetap (Tidak Ikut Scrolling, bebas negative margin bawaan DialogFooter) */}
        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-900/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" onClick={handleSubmit}>
            {isEdit ? "Simpan Perubahan" : "Simpan & Publikasikan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
