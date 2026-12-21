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

const { articleFormSchema } = await import("./article-schema.ts");

const full = {
  title: "Kerja Bakti RW 04",
  subtitle: "Pemilahan sampah organik",
  category: "Kegiatan Warga",
  location: "RW 04 · Kelurahan Gempolsari",
  excerpt: "Ringkasan",
  content: "Paragraf satu.\n\nParagraf dua.",
  coverImage: "/images/cards/card-01.png",
  galleryImages: [],
};

test("form kosong menghasilkan enam pesan lama di path masing-masing", () => {
  const r = articleFormSchema.safeParse({
    ...full,
    title: "",
    subtitle: " ",
    location: "",
    excerpt: "",
    content: "",
    coverImage: "",
  });
  const byPath = Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
  assert.deepEqual(byPath, {
    title: "Judul aktivitas wajib diisi.",
    subtitle: "Sub judul aktivitas wajib diisi.",
    location: "Lokasi aktivitas wajib diisi.",
    excerpt: "Ringkasan singkat wajib diisi.",
    content: "Isi aktivitas wajib diisi.",
    coverImage: "Gambar sampul utama wajib diunggah.",
  });
});

test("form lengkap lolos", () => {
  assert.equal(articleFormSchema.safeParse(full).success, true);
});

test("kategori bebas sesuai API, tetapi tidak boleh kosong atau lebih dari 100 karakter", () => {
  assert.equal(articleFormSchema.safeParse({ ...full, category: "Lain" }).success, true);
  assert.equal(articleFormSchema.safeParse({ ...full, category: " " }).success, false);
  assert.equal(articleFormSchema.safeParse({ ...full, category: "x".repeat(101) }).success, false);
});
