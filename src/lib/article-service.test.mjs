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

const {
  buildArticleFormData,
  readArticleFormData,
  splitParagraphs,
  toAdminArticle,
  toPublicArticle,
} = await import("./article-service.ts");

const dto = {
  id: 7,
  slug: "kerja-bakti",
  title: "Kerja Bakti",
  subtitle: null,
  excerpt: "Ringkasan",
  category: "Edukasi",
  location: "RW 04",
  author_name: "Admin Kelurahan",
  cover_image_url: null,
  gallery_images: [],
  published_at: "2026-12-09T18:05:00Z",
  status: "published",
  clicks_count: 5,
  shares_count: 2,
  created_at: null,
  updated_at: null,
};

test("toPublicArticle memakai WIB dan tidak meneruskan penghitung (BR-04, BR-14)", () => {
  const article = toPublicArticle(dto);
  assert.equal(article.publishedAtWib, "10 Des 2026, 01.05 WIB");
  assert.equal(article.coverImageUrl, null);
  for (const key of ["clicksCount", "sharesCount", "status"]) assert.equal(key in article, false);
});

test("toAdminArticle memuat penghitung; draft tanpa tanggal terbit tampil —", () => {
  const article = toAdminArticle({ ...dto, status: "draft", published_at: null });
  assert.equal(article.publishedAtWib, "—");
  assert.deepEqual([article.status, article.clicksCount, article.sharesCount], ["draft", 5, 2]);
});

test("splitParagraphs membuang baris kosong, termasuk CRLF", () => {
  assert.deepEqual(splitParagraphs("Satu.\r\n\r\n Dua. \n"), ["Satu.", "Dua."]);
  assert.deepEqual(splitParagraphs(""), []);
});

test("buildArticleFormData ↔ readArticleFormData: kunci API, galeri berkurung siku, undefined tidak dikirim", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });
  const body = buildArticleFormData({ title: "T", authorName: "A", subtitle: "", galleryImages: [file, file] });
  assert.deepEqual([...body.keys()], ["title", "subtitle", "author_name", "gallery_images[]", "gallery_images[]"]);
  const read = readArticleFormData(body);
  assert.equal(read.author_name, "A");
  assert.equal(read.gallery_images.length, 2);
  assert.equal("gallery_images" in readArticleFormData(buildArticleFormData({ title: "T" })), false);
});
