import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const s = await import("./article-schemas.ts");

const article = {
  id: 7,
  slug: "kerja-bakti",
  title: "Kerja Bakti",
  subtitle: null,
  excerpt: null,
  category: "Edukasi",
  location: "RW 04",
  author_name: "Admin Kelurahan",
  cover_image_url: "https://api.test/storage/a.png",
  gallery_images: ["https://api.test/storage/b.png"],
  published_at: "2026-12-10T02:00:00+07:00",
  status: "published",
  clicks_count: 5,
  share_count: 2,
  shares_count: 2,
  created_at: null,
  updated_at: null,
};
const pagination = { current_page: 1, last_page: 1, per_page: 10, total: 1, from: 1, to: 1 };
const options = { categories: ["Edukasi"], locations: ["RW 04"] };
const ok = { success: true, message: "ok" };
const image = (bytes = 10, type = "image/png") => new File([new Uint8Array(bytes)], "a.png", { type });

test("respons kosong live dari GET /v1/public/articles diterima", () => {
  const live = {
    success: true,
    message: "Artikel tidak ditemukan.",
    data: { articles: [] },
    meta: {
      pagination: { current_page: 1, last_page: 1, per_page: 10, total: 0, from: null, to: null },
      filters: { q: null, category: null, location: null },
      options: { categories: [], locations: [] },
    },
  };
  assert.equal(s.publicArticleListResponseSchema.safeParse(live).success, true);
});

test("data publik tidak pernah memuat penghitung atau status (BR-14, FR-121)", () => {
  const list = s.publicArticleListResponseSchema.parse({
    ...ok,
    data: { articles: [article] },
    meta: { pagination, options },
  });
  const detail = s.publicArticleDetailResponseSchema.parse({ ...ok, data: { ...article, content: "Isi" }, meta: [] });
  const share = s.publicArticleShareResponseSchema.parse({ ...ok, data: { share_count: 9, shares_count: 9 }, meta: [] });
  for (const value of [list, detail, share]) {
    assert.doesNotMatch(JSON.stringify(value), /clicks_count|shares?_count|"status"/);
  }
});

test("daftar admin memuat ringkasan, paginasi, opsi, dan penghitung", () => {
  const res = s.adminArticleListResponseSchema.parse({
    ...ok,
    data: { articles: [article] },
    meta: {
      summary: { total_articles: 1, total_clicks: 5, total_published: 1, total_draft: 0, total_shares: 2 },
      pagination,
      filters: {},
      options,
    },
  });
  assert.equal(res.data.articles[0].clicks_count, 5);
  assert.equal(res.meta.summary.total_shares, 2);
});

test("detail admin menerima angka berupa string seperti tertulis di OpenAPI, menolak yang bukan angka", () => {
  const detail = { ...article, content: "Isi", id: "7", clicks_count: "5", shares_count: "2" };
  const res = s.adminArticleDetailResponseSchema.parse({ ...ok, data: detail, meta: [] });
  assert.deepEqual([res.data.id, res.data.clicks_count, res.data.shares_count], [7, 5, 2]);
  const bad = { ...detail, clicks_count: "" };
  assert.equal(s.adminArticleDetailResponseSchema.safeParse({ ...ok, data: bad, meta: [] }).success, false);
});

test("POST boleh mengembalikan sampul null dan galeri kosong; status asing ditolak", () => {
  const data = { ...article, content: "Isi", cover_image_url: null, gallery_images: [] };
  assert.equal(s.adminArticleDetailResponseSchema.safeParse({ ...ok, data, meta: [] }).success, true);
  const odd = { ...data, status: "deleted" };
  assert.equal(s.adminArticleDetailResponseSchema.safeParse({ ...ok, data: odd, meta: [] }).success, false);
});

test("permintaan create mewajibkan sampul; update boleh sebagian", () => {
  const body = { title: "T", category: "C", location: "L", author_name: "A", content: "Isi" };
  assert.equal(s.articleStoreRequestSchema.safeParse({ ...body, cover_image: image() }).success, true);
  assert.equal(
    s.articleStoreRequestSchema.safeParse(body).error.issues[0].message,
    "Gambar sampul utama wajib diunggah.",
  );
  assert.equal(s.articleUpdateRequestSchema.safeParse({ title: "Baru" }).success, true);
  assert.equal(s.articleUpdateRequestSchema.safeParse({ title: " " }).success, false);
});

test("batas gambar: 2048 KB, PNG/JPG/WebP, maksimal 10 galeri", () => {
  assert.equal(s.articleImageSchema.safeParse(image(2048 * 1024)).success, true);
  assert.equal(s.articleImageSchema.safeParse(image(2048 * 1024 + 1)).success, false);
  assert.equal(s.articleImageSchema.safeParse(image(10, "image/svg+xml")).success, false);
  const gallery = (n) => ({ gallery_images: Array.from({ length: n }, () => image()) });
  assert.equal(s.articleUpdateRequestSchema.safeParse(gallery(10)).success, true);
  assert.equal(s.articleUpdateRequestSchema.safeParse(gallery(11)).success, false);
});
