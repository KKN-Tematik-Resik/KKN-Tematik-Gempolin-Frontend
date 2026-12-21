// Skema respons & permintaan modul Artikel (publik dan admin).
import { z } from "zod";

// OpenAPI menulis id & penghitung sebagai string di detail admin, integer di endpoint lain: terima keduanya.
const count = z
  .union([z.number(), z.string().trim().min(1)])
  .transform(Number)
  .pipe(z.number().int().nonnegative());

export const ARTICLE_STATUSES = ["draft", "published"] as const;

// z.object membuang key yang tidak dideklarasikan: clicks_count/shares_count tidak pernah lolos ke publik (BR-14, FR-121).
export const publicArticleSchema = z.object({
  id: count,
  slug: z.string().min(1),
  title: z.string(),
  subtitle: z.string().nullable(),
  excerpt: z.string().nullable(),
  category: z.string(),
  location: z.string(),
  author_name: z.string(),
  cover_image_url: z.string().nullable(),
  gallery_images: z.array(z.string()),
  published_at: z.string().nullable(),
});

export const publicArticleDetailSchema = publicArticleSchema.extend({ content: z.string() });

export const adminArticleSchema = publicArticleSchema.extend({
  status: z.enum(ARTICLE_STATUSES),
  clicks_count: count,
  shares_count: count,
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});

export const adminArticleDetailSchema = adminArticleSchema.extend({ content: z.string() });

const paginationSchema = z.object({
  current_page: z.number().int().positive(),
  last_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  from: z.number().int().nullable(),
  to: z.number().int().nullable(),
});

const optionsSchema = z.object({
  categories: z.array(z.string()),
  locations: z.array(z.string()),
});

const summarySchema = z.object({
  total_articles: count,
  total_clicks: count,
  total_published: count,
  total_draft: count,
  total_shares: count,
});

const envelope = z.object({ success: z.literal(true), message: z.string() });

export const publicArticleListResponseSchema = envelope.extend({
  data: z.object({ articles: z.array(publicArticleSchema) }),
  meta: z.object({ pagination: paginationSchema, options: optionsSchema }),
});

export const publicArticleDetailResponseSchema = envelope.extend({ data: publicArticleDetailSchema });

/** Backend mengembalikan share_count di endpoint publik; `data` sengaja tidak dideklarasikan (BR-14, FR-121). */
export const publicArticleShareResponseSchema = envelope;

export const adminArticleListResponseSchema = envelope.extend({
  data: z.object({ articles: z.array(adminArticleSchema) }),
  meta: z.object({ summary: summarySchema, pagination: paginationSchema, options: optionsSchema }),
});

/** Dipakai bersama oleh GET detail, POST, dan PATCH. */
export const adminArticleDetailResponseSchema = envelope.extend({ data: adminArticleDetailSchema });

export const adminArticleDeleteResponseSchema = envelope.extend({ data: z.null() });

export type PublicArticleDto = z.infer<typeof publicArticleSchema>;
export type AdminArticleDto = z.infer<typeof adminArticleSchema>;
export type ArticlePaginationDto = z.infer<typeof paginationSchema>;
export type ArticleSummaryDto = z.infer<typeof summarySchema>;

// --- Permintaan (StoreArticleRequest / UpdateArticleRequest) ---

export const MAX_ARTICLE_IMAGE_BYTES = 2048 * 1024;
export const MAX_ARTICLE_GALLERY_IMAGES = 10;
export const ARTICLE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const articleImageSchema = z
  .instanceof(File, { message: "Gambar sampul utama wajib diunggah." })
  .refine((f) => ARTICLE_IMAGE_TYPES.includes(f.type), {
    message: "Format gambar harus PNG, JPG, atau WebP.",
    abort: true,
  })
  .refine((f) => f.size > 0 && f.size <= MAX_ARTICLE_IMAGE_BYTES, {
    message: "Ukuran setiap gambar maksimal 2 MB.",
  });

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} maksimal ${max} karakter.`);

export const articleStoreRequestSchema = z.object({
  title: requiredText("Judul aktivitas", 255),
  subtitle: z.string().trim().max(255, "Sub judul maksimal 255 karakter.").optional(),
  excerpt: z.string().trim().max(1000, "Ringkasan maksimal 1000 karakter.").optional(),
  category: requiredText("Kategori", 100),
  location: requiredText("Lokasi aktivitas", 150),
  author_name: requiredText("Nama penulis", 150),
  content: z.string().trim().min(1, "Isi aktivitas wajib diisi."),
  cover_image: articleImageSchema,
  gallery_images: z
    .array(articleImageSchema)
    .max(MAX_ARTICLE_GALLERY_IMAGES, `Gambar dokumentasi maksimal ${MAX_ARTICLE_GALLERY_IMAGES} berkas.`)
    .optional(),
  status: z.enum(ARTICLE_STATUSES).optional(),
  published_at: z.iso.datetime({ offset: true }).optional(),
});

export const articleUpdateRequestSchema = articleStoreRequestSchema.partial();

/** Pesan per field untuk 422 dari backend; teks backend tidak pernah ditampilkan (NFR-22). */
export const ARTICLE_FIELD_MESSAGES: Record<string, string> = {
  title: "Judul aktivitas belum sesuai.",
  subtitle: "Sub judul belum sesuai.",
  excerpt: "Ringkasan belum sesuai.",
  category: "Kategori belum sesuai.",
  location: "Lokasi belum sesuai.",
  author_name: "Nama penulis belum sesuai.",
  content: "Isi aktivitas belum sesuai.",
  cover_image: "Gambar sampul belum sesuai (PNG, JPG, atau WebP; maksimal 2 MB).",
  gallery_images: "Gambar dokumentasi belum sesuai (maksimal 10 berkas, masing-masing 2 MB).",
  status: "Status aktivitas belum sesuai.",
  published_at: "Tanggal terbit belum sesuai.",
};
