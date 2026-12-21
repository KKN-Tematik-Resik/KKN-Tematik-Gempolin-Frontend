// Validasi form aktivitas; batas panjang mengikuti StoreArticleRequest.
import { z } from "zod";

const required = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `Maksimal ${max} karakter.`);

export const articleFormSchema = z.object({
  title: required("Judul aktivitas wajib diisi.", 255),
  subtitle: required("Sub judul aktivitas wajib diisi.", 255),
  category: required("Kategori wajib diisi.", 100),
  location: required("Lokasi aktivitas wajib diisi.", 150),
  excerpt: required("Ringkasan singkat wajib diisi.", 1000),
  content: z.string().trim().min(1, "Isi aktivitas wajib diisi."),
  // String pratinjau (data URL atau URL lama); berkas aslinya disimpan terpisah di modal.
  coverImage: z.string().min(1, "Gambar sampul utama wajib diunggah."),
  galleryImages: z.array(z.string()),
});

export type ArticleFormData = z.infer<typeof articleFormSchema>;
