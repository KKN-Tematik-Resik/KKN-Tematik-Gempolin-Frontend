import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const srcRoot = path.resolve(import.meta.dirname, "../../..");
const toUrl = (file) => pathToFileURL(path.join(srcRoot, file)).href;
const stub = (code) => `data:text/javascript,${encodeURIComponent(code)}`;
const STUBS = {
  "@/components/ui/badge": stub("export const Badge = (p) => p.children;"),
  "@/components/ui/progress-bar": stub("export const Progress = () => '[progress]';"),
  "@/icons": stub("export const RegenerateIcon = () => null; export const TrashBinIcon = () => null;"),
  "@/utils": toUrl("utils/index.ts"),
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (STUBS[specifier]) return { url: STUBS[specifier], shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.includes("/src/utils/") && !path.extname(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

const { default: IndicatorCard } = await import(toUrl("components/shared/indicator-card/index.tsx"));

const render = (props) =>
  renderToStaticMarkup(
    createElement(IndicatorCard, {
      label: "Rumah Memilah",
      numerator: 0,
      denominator: 2512,
      percentage: null,
      activity: "memilah",
      objectType: "rumah",
      ...props,
    }),
  );

test("indikator tidak tersedia dengan penyebut positif: tanpa klaim 0 Rumah dan tanpa bilah", () => {
  const html = render({});
  assert.match(html, /Indikator belum tersedia/);
  assert.doesNotMatch(html, /Penyebut belum terdata/);
  assert.doesNotMatch(html, /\[progress\]/);
});

test("penyebut nol: penyebut belum terdata, tanpa bilah", () => {
  const html = render({ denominator: 0 });
  assert.match(html, /Penyebut belum terdata \(0 Rumah\)/);
  assert.doesNotMatch(html, /\[progress\]/);
});

test("nilai tersedia, termasuk 0 nyata, tetap menampilkan bilah", () => {
  const html = render({ percentage: 0 });
  assert.match(html, /0 dari 2\.512 Rumah/);
  assert.match(html, /\[progress\]/);
});
