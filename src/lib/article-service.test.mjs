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
  getPublishedPublicArticleBySlug,
  getPublishedPublicArticles,
  recordAnonymousArticleClick,
} = await import("./article-service.ts");

test("getPublishedPublicArticles returns only published articles without clickCount (FS-10)", () => {
  const articles = getPublishedPublicArticles();
  assert.equal(articles.length, 4);

  for (const item of articles) {
    assert.equal("clickCount" in item, false);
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
