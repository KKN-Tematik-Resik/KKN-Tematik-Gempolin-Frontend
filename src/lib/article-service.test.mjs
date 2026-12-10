import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { mockArticlesData } = await import("../data/mock/articles-data.ts");
const {
  createAdminArticle,
  deleteAdminArticle,
  getAdminArticles,
  getPublishedPublicArticleBySlug,
  getPublishedPublicArticles,
  recordAnonymousArticleClick,
  recordAnonymousArticleShare,
  updateAdminArticle,
} = await import("./article-service.ts");

test("getPublishedPublicArticles returns only published articles without clickCount (FS-10)", () => {
  const articles = getPublishedPublicArticles();
  assert.equal(articles.length, 4);

  for (const item of articles) {
    assert.equal("clickCount" in item, false);
    assert.equal("shareCount" in item, false);
    assert.equal("status" in item, false);
    assert.ok(item.coverImage.length > 0);
    assert.ok(item.title.length > 0);
    assert.ok(item.category.length > 0);
    assert.ok(item.location.length > 0);
  }
});

test("getPublishedPublicArticleBySlug returns null for deleted or missing article (UC-27 Alternatif)", () => {
  const deleted = getPublishedPublicArticleBySlug(
    "arsip-pengumuman-kerja-bakti-oktober",
  );
  assert.equal(deleted, null);

  const missing = getPublishedPublicArticleBySlug("artikel-tidak-pernah-ada");
  assert.equal(missing, null);

  const active = getPublishedPublicArticleBySlug(
    "panduan-pilah-sampah-organik-dan-non-organik-dari-rumah",
  );
  assert.ok(active !== null);
  assert.equal("clickCount" in active, false);
  assert.equal("shareCount" in active, false);
  assert.ok(active.content.length > 0);
  assert.equal(active.galleryImages.length, 3);

  const withoutGallery = getPublishedPublicArticleBySlug(
    "jadwal-pengangkutan-gempolin-november-2026",
  );
  assert.ok(withoutGallery !== null);
  assert.deepEqual(withoutGallery.galleryImages, []);
});

test("recordAnonymousArticleClick increments only published articles without visitor identity (BR-14)", () => {
  const slug = "panduan-pilah-sampah-organik-dan-non-organik-dari-rumah";
  const record = mockArticlesData.find((a) => a.slug === slug);
  assert.ok(record);
  const before = record.clickCount;

  const okResult = recordAnonymousArticleClick(slug);
  assert.equal(okResult.recorded, true);
  assert.equal(record.clickCount, before + 1);

  const deletedRecord = mockArticlesData.find(
    (a) => a.slug === "arsip-pengumuman-kerja-bakti-oktober",
  );
  assert.ok(deletedRecord);
  const deletedBefore = deletedRecord.clickCount;

  const deletedResult = recordAnonymousArticleClick(
    "arsip-pengumuman-kerja-bakti-oktober",
  );
  assert.equal(deletedResult.recorded, false);
  assert.equal(deletedRecord.clickCount, deletedBefore);
});

test("recordAnonymousArticleShare increments only published articles without visitor identity (UC-28)", () => {
  const slug = "panduan-pilah-sampah-organik-dan-non-organik-dari-rumah";
  const record = mockArticlesData.find((a) => a.slug === slug);
  assert.ok(record);
  const before = record.shareCount;

  const okResult = recordAnonymousArticleShare(slug);
  assert.equal(okResult.recorded, true);
  assert.equal(record.shareCount, before + 1);

  const deletedResult = recordAnonymousArticleShare(
    "arsip-pengumuman-kerja-bakti-oktober",
  );
  assert.equal(deletedResult.recorded, false);
});

test("admin CRUD creates, updates, and deletes articles across admin and public views (UC-24..UC-26)", () => {
  const initialAdminCount = getAdminArticles().length;

  const created = createAdminArticle({
    title: "Sosialisasi Bank Kompos RW 07",
    subtitle: "Edukasi pemilahan sampah rumah tangga bersama warga RW 07",
    category: "Kegiatan Warga",
    location: "RW 07 · Kelurahan Gempolsari",
    excerpt: "Sosialisasi pengolahan sampah organik rumah tangga.",
    content: ["Paragraf pertama sosialisasi.", "Paragraf kedua pelaksanaan."],
    coverImage: "/images/cards/card-01.png",
    galleryImages: ["/images/grid-image/image-02.png"],
  });

  assert.equal(created.clickCount, 0);
  assert.equal(created.shareCount, 0);
  assert.equal(created.slug, "sosialisasi-bank-kompos-rw-07");
  assert.equal(
    created.subtitle,
    "Edukasi pemilahan sampah rumah tangga bersama warga RW 07",
  );
  assert.equal(getAdminArticles().length, initialAdminCount + 1);
  assert.ok(getPublishedPublicArticleBySlug(created.slug) !== null);

  const updated = updateAdminArticle(created.id, {
    title: "Sosialisasi Bank Kompos RW 07 (Revisi)",
    subtitle: "Sub judul diperbarui",
    category: "Edukasi",
    location: "RW 07 · Gempolsari",
    excerpt: "Ringkasan diperbarui.",
    content: ["Paragraf baru."],
    coverImage: "/images/cards/card-02.png",
    galleryImages: [],
  });
  assert.ok(updated !== null);
  assert.equal(updated.title, "Sosialisasi Bank Kompos RW 07 (Revisi)");
  assert.equal(updated.subtitle, "Sub judul diperbarui");
  assert.equal(updated.category, "Edukasi");

  const deleted = deleteAdminArticle(created.id);
  assert.equal(deleted, true);
  assert.equal(getAdminArticles().length, initialAdminCount);
  assert.equal(getPublishedPublicArticleBySlug(created.slug), null);
});
