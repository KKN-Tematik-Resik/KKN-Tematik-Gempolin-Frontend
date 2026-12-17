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

const { z } = await import("zod");
const { apiFetch, ApiError, getApiErrorMessage } = await import("./client.ts");

const schema = z.object({ success: z.boolean(), data: z.object({ n: z.number() }) });
const okBody = { success: true, data: { n: 1 } };

function stubFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return handler(url, init);
  };
  return calls;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test.beforeEach(() => {
  process.env.API_BASE_URL = "https://api.test/api/";
});

test("builds URL with query and drops empty values", async () => {
  const calls = stubFetch(() => json(okBody));
  await apiFetch({ path: "/v1/public/summary", query: { rw: "01", rt: null, from: "", limit: 5 }, schema });
  assert.equal(calls[0].url, "https://api.test/api/v1/public/summary?rw=01&limit=5");
});

test("public GET is cached 300s with report tag", async () => {
  const calls = stubFetch(() => json(okBody));
  await apiFetch({ path: "/v1/public/regions", schema });
  assert.deepEqual(calls[0].init.next, { revalidate: 300, tags: ["report"] });
  assert.equal(calls[0].init.headers.Authorization, undefined);
});

test("token GET is no-store with Bearer", async () => {
  const calls = stubFetch(() => json(okBody));
  await apiFetch({ path: "/v1/admin/summary", schema, token: "abc" });
  assert.equal(calls[0].init.cache, "no-store");
  assert.equal(calls[0].init.next, undefined);
  assert.equal(calls[0].init.headers.Authorization, "Bearer abc");
});

test("returns parsed data on success", async () => {
  stubFetch(() => json(okBody));
  const result = await apiFetch({ path: "/v1/x", schema });
  assert.equal(result.data.n, 1);
});

test("422 becomes ApiError with fieldErrors", async () => {
  const msg = "Tanggal akhir tidak boleh lebih awal daripada tanggal awal.";
  stubFetch(() => json({ message: msg, errors: { to: [msg] } }, 422));
  await assert.rejects(apiFetch({ path: "/v1/x", schema }), (e) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.kind, "http");
    assert.equal(e.status, 422);
    assert.equal(e.fieldErrors.to[0], msg);
    return true;
  });
});

test("schema mismatch becomes invalid_response", async () => {
  stubFetch(() => json({ success: true }));
  const original = console.error;
  console.error = () => {};
  try {
    await assert.rejects(apiFetch({ path: "/v1/x", schema }), (e) => e.kind === "invalid_response");
  } finally {
    console.error = original;
  }
});

test("timeout becomes kind timeout", async () => {
  stubFetch(() => Promise.reject(new DOMException("x", "TimeoutError")));
  await assert.rejects(apiFetch({ path: "/v1/x", schema }), (e) => {
    assert.equal(e.kind, "timeout");
    assert.equal(
      getApiErrorMessage(e),
      "Server data sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
    );
    return true;
  });
});

test("network failure becomes kind network", async () => {
  stubFetch(() => Promise.reject(new TypeError("fetch failed")));
  await assert.rejects(apiFetch({ path: "/v1/x", schema }), (e) => e.kind === "network");
});

test("missing API_BASE_URL becomes config", async () => {
  delete process.env.API_BASE_URL;
  stubFetch(() => json(okBody));
  await assert.rejects(apiFetch({ path: "/v1/x", schema }), (e) => e.kind === "config");
});

test("getApiErrorMessage maps every status", () => {
  const http = (status) => new ApiError("http", status, "x", {});
  assert.equal(getApiErrorMessage(http(401)), "Sesi Anda telah berakhir. Silakan masuk kembali.");
  assert.equal(getApiErrorMessage(http(403)), "Anda tidak memiliki akses ke halaman ini.");
  assert.equal(getApiErrorMessage(http(404)), "Data yang dicari tidak ditemukan.");
  assert.equal(getApiErrorMessage(http(409)), "Data sudah berubah. Muat ulang halaman lalu coba lagi.");
  assert.equal(
    getApiErrorMessage(http(422)),
    "Data yang dikirim belum sesuai. Periksa kembali isian Anda.",
  );
  assert.equal(
    getApiErrorMessage(http(429)),
    "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  );
  const generic = "Terjadi kendala pada sistem. Coba lagi beberapa saat lagi.";
  assert.equal(getApiErrorMessage(http(500)), generic);
  assert.equal(getApiErrorMessage(new Error("x")), generic);
});

test("getApiErrorMessage never leaks backend text", () => {
  const e = new ApiError("http", 422, "SQLSTATE[23000]: Integrity constraint", {
    username: ["The username has already been taken."],
  });
  const msg = getApiErrorMessage(e);
  assert.ok(!msg.includes("SQLSTATE"));
  assert.ok(!msg.includes("username"));
});
