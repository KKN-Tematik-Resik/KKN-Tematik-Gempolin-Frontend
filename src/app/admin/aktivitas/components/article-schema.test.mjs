import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../../../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { articleFormSchema, articleEditSchema } = await import("./article-schema.ts");

const full = {
  title: "Kerja Bakti RW 04",
  subtitle: "Pemilahan sampah organik",
  category: "Kegiatan Warga",
  authorName: "Admin Kelurahan Gempolsari",
  status: "published",
  location: "RW 04 · Kelurahan Gempolsari",
  excerpt: "Ringkasan",
  content: "Paragraf satu.\n\nParagraf dua.",
  coverImage: "/images/cards/card-01.png",
  galleryImages: [],
};

test("pesan validasi muncul pada masing-masing isian yang kosong", () => {
  const r = articleFormSchema.safeParse({
    ...full,
    title: "",
    subtitle: " ",
    location: "",
    authorName: "  ",
    status: "",
    excerpt: "",
    content: "",
    coverImage: "",
  });
  const byPath = Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
  assert.deepEqual(byPath, {
    title: "Judul aktivitas wajib diisi.",
    subtitle: "Sub judul aktivitas wajib diisi.",
    location: "Lokasi aktivitas wajib diisi.",
    authorName: "Nama penulis wajib diisi.",
    status: "Pilih status Draf atau Terbit.",
    excerpt: "Ringkasan singkat wajib diisi.",
    content: "Isi aktivitas wajib diisi.",
    coverImage: "Gambar sampul utama wajib diunggah.",
  });
});

test("form lengkap lolos", () => {
  assert.equal(articleFormSchema.safeParse(full).success, true);
});

test("penulis dan status mengikuti kontrak API", () => {
  for (const schema of [articleFormSchema, articleEditSchema]) {
    assert.equal(schema.safeParse({ ...full, authorName: "a".repeat(151) }).success, false);
    assert.equal(schema.safeParse({ ...full, status: "archived" }).success, false);
    assert.equal(schema.parse({ ...full, status: "draft" }).status, "draft");
  }
});

test("sampul wajib saat tambah, tetapi artikel lama tanpa sampul bisa diubah", () => {
  const article = { ...full, coverImage: "" };
  assert.equal(articleFormSchema.safeParse(article).success, false);
  assert.equal(articleEditSchema.safeParse({ ...article, subtitle: "", excerpt: "" }).success, true);
});

test("kategori bebas sesuai API, tetapi tidak boleh kosong atau lebih dari 100 karakter", () => {
  assert.equal(articleFormSchema.safeParse({ ...full, category: "Lain" }).success, true);
  assert.equal(articleFormSchema.safeParse({ ...full, category: " " }).success, false);
  assert.equal(articleFormSchema.safeParse({ ...full, category: "x".repeat(101) }).success, false);
});
