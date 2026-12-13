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
    if (specifier === "./public-translator" && context.parentURL) {
      const parentDir = path.dirname(
        new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
      );
      const target = path.join(parentDir, "public-translator.ts");
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { getImmediateTranslation } = await import("./dynamic-translate.ts");
const { parseGoogleTranslatePayload, translatePublicText } = await import(
  "./public-translator.ts"
);

test("translatePublicText translates exact public phrases cleanly", () => {
  assert.equal(translatePublicText("Dashboard Publik"), "Public Dashboard");
  assert.equal(translatePublicText("Partisipasi Warga"), "Resident Participation");
  assert.equal(translatePublicText("Salin Tautan"), "Copy Link");
  assert.equal(translatePublicText("Tautan disalin"), "Link copied");
  assert.equal(translatePublicText("  Atur Ulang "), "  Reset ");
  assert.equal(
    translatePublicText("Rapor Partisipasi RT"),
    "RT Participation Report",
  );
  assert.equal(
    translatePublicText("Wilayah Administrasi"),
    "Administrative Area",
  );
});

test("translatePublicText handles multiline text, dynamic patterns, and units", () => {
  assert.equal(translatePublicText("Semua (66)"), "All (66)");
  assert.equal(translatePublicText("Oktober 2026"), "October 2026");
  assert.equal(translatePublicText("1.240 dari 2.000"), "1.240 of 2.000");
  assert.equal(translatePublicText("15.340"), "15.340");
  assert.equal(translatePublicText("Hal. 2 dari 7"), "Page 2 of 7");
  assert.equal(translatePublicText(" dari 250 Rumah"), " of 250 Houses");
  assert.equal(translatePublicText("1.200 hunian"), "1.200 units");
  assert.equal(
    translatePublicText(
      "Persentase rumah yang aktif memilah sampah secara mandiri.",
    ),
    "Percentage of houses actively sorting waste independently.",
  );
  assert.equal(
    translatePublicText(
      "Visualisasi geografis sebaran 5-kelas partisipasi pilah-olah sampah di\n          67 RT Kelurahan Gempolsari.",
    ),
    "Geographic visualization of 5-class waste sorting and processing participation across 67 RTs in Gempolsari Sub-district.",
  );
  assert.equal(
    translatePublicText(
      "© 2026 Kelurahan Gempolsari. Gempolin — Sistem Informasi\n          Pengelolaan Sampah.",
    ),
    "© 2026 Gempolsari Sub-district. Gempolin — Waste Management Information System.",
  );
});

test("parseGoogleTranslatePayload parses multi-segment response and preserves domain terms", () => {
  const payload = [
    [
      ["Community cleanup in ", "Kerja bakti di "],
      ["gempolsari via gempolin at 08:00 wib.", "gempolsari lewat gempolin pukul 08.00 wib."],
    ],
  ];
  assert.equal(
    parseGoogleTranslatePayload(payload, "fallback"),
    "Community cleanup in Gempolsari via Gempolin at 08:00 WIB.",
  );
  assert.equal(parseGoogleTranslatePayload(null, "fallback"), "fallback");
  assert.equal(
    getImmediateTranslation("Kegiatan Warga", "en"),
    "Community Activity",
  );
  assert.equal(
    getImmediateTranslation("Kegiatan Warga", "id"),
    "Kegiatan Warga",
  );
  // Pastikan judul artikel panjang dengan kata bulan tidak dipotong setengah-terjemah sebelum /api/translate
  const longArticleTitle = "Kerja Bakti Pemilahan Sampah Bulan Oktober di RW 03";
  assert.equal(translatePublicText(longArticleTitle), longArticleTitle);
});
