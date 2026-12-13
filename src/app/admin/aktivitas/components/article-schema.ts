// Validasi form aktivitas (tanpa API: artikel belum punya endpoint, data tetap mock).
import { z } from "zod";

const required = (message: string) => z.string().trim().min(1, message);

export const articleFormSchema = z.object({
  title: required("Judul aktivitas wajib diisi."),
  subtitle: required("Sub judul aktivitas wajib diisi."),
  category: z.enum(["Edukasi", "Kegiatan Warga", "Pengumuman", "Inovasi"]),
  location: required("Lokasi aktivitas wajib diisi."),
  excerpt: required("Ringkasan singkat wajib diisi."),
  // Satu string di form; dipecah per paragraf saat disimpan.
  content: required("Isi aktivitas wajib diisi."),
  coverImage: required("Gambar sampul utama wajib diunggah."),
  galleryImages: z.array(z.string()),
});

export type ArticleFormData = z.infer<typeof articleFormSchema>;
