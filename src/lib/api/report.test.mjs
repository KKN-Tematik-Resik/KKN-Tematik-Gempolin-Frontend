import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "../..");
const fixtureDir = path.resolve(srcRoot, "../tests/fixtures/api");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const report = await import("./report.ts");
const { ApiError } = await import("./client.ts");
const fx = (name) => fs.readFileSync(path.join(fixtureDir, name), "utf8");

function stubFetch(fixture) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(fx(fixture), { status: 200 });
  };
  return calls;
}

test.beforeEach(() => {
  process.env.API_BASE_URL = "https://api.test/api";
});

test("public summary hits /v1/public without auth", async () => {
  const calls = stubFetch("public-summary.json");
  const res = await report.getSummary({ rw: "01" });
  assert.ok(calls[0].url.startsWith("https://api.test/api/v1/public/summary?rw=01"));
  assert.equal(calls[0].init.headers.Authorization, undefined);
  assert.equal(res.data.gempolin.verified_weight_kg, 23357.935);
});

test("token switches to /v1/admin with Bearer", async () => {
  const calls = stubFetch("public-gempolin-summary.json");
  await report.getGempolinSummary({}, "t");
  assert.equal(calls[0].url, "https://api.test/api/v1/admin/gempolin/summary");
  assert.equal(calls[0].init.headers.Authorization, "Bearer t");
});

test('rw "all" is not sent', async () => {
  const calls = stubFetch("public-summary.json");
  await report.getSummary({ rw: "all", rt: "all" });
  assert.equal(calls[0].url, "https://api.test/api/v1/public/summary");
});

test("admin-only fetchers use admin paths", async () => {
  const calls = stubFetch("admin-sources-status.json");
  await report.getSourcesStatus("t");
  assert.equal(calls[0].url, "https://api.test/api/v1/admin/sources/status");
});

test("nullOn422 returns null on 422 and rethrows 500", async () => {
  assert.equal(await report.nullOn422(Promise.reject(new ApiError("http", 422, "x"))), null);
  await assert.rejects(report.nullOn422(Promise.reject(new ApiError("http", 500, "x"))));
  assert.equal(await report.nullOn422(Promise.resolve(5)), 5);
});
