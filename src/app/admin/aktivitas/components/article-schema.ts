// Validasi form aktivitas; batas panjang mengikuti StoreArticleRequest.
import { ARTICLE_STATUSES } from "@/lib/api/article-schemas";
import { z } from "zod";

const required = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `Maksimal ${max} karakter.`);

export const articleFormSchema = z.object({
  title: required("Judul aktivitas wajib diisi.", 255),
  subtitle: required("Sub judul aktivitas wajib diisi.", 255),
  category: required("Kategori wajib diisi.", 100),
  location: required("Lokasi aktivitas wajib diisi.", 150),
  authorName: required("Nama penulis wajib diisi.", 150),
  status: z.enum(ARTICLE_STATUSES, { message: "Pilih status Draf atau Terbit." }),
  excerpt: required("Ringkasan singkat wajib diisi.", 1000),
  content: z.string().trim().min(1, "Isi aktivitas wajib diisi."),
  // String pratinjau (data URL atau URL lama); berkas aslinya disimpan terpisah di modal.
  coverImage: z.string().min(1, "Gambar sampul utama wajib diunggah."),
  galleryImages: z.array(z.string()),
});

// Artikel lama bisa tidak memiliki sampul, sub judul, atau ringkasan.
export const articleEditSchema = articleFormSchema.extend({
  coverImage: z.string(),
  subtitle: z.string().trim().max(255, "Maksimal 255 karakter."),
  excerpt: z.string().trim().max(1000, "Maksimal 1000 karakter."),
});

export type ArticleFormData = z.infer<typeof articleFormSchema>;

export const articleFormFields: Record<string, keyof ArticleFormData> = {
  title: "title",
  subtitle: "subtitle",
  category: "category",
  location: "location",
  author_name: "authorName",
  status: "status",
  excerpt: "excerpt",
  content: "content",
  cover_image: "coverImage",
  gallery_images: "galleryImages",
};
