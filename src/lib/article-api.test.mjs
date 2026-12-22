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

const api = await import("./article-api.ts");
const { ApiError } = await import("./api/client.ts");

const dto = {
  id: 7,
  slug: "kerja-bakti",
  title: "Kerja Bakti",
  subtitle: null,
  excerpt: null,
  category: "Edukasi",
  location: "RW 04",
  author_name: "Admin Kelurahan",
  cover_image_url: null,
  gallery_images: [],
  published_at: null,
  status: "published",
  clicks_count: 5,
  share_count: 2,
  shares_count: 2,
  created_at: null,
  updated_at: null,
};
const detail = { success: true, message: "ok", data: { ...dto, content: "Satu.\n\nDua." }, meta: [] };
const meta = {
  summary: { total_articles: 1, total_clicks: 5, total_published: 1, total_draft: 0, total_shares: 2 },
  pagination: { current_page: 2, last_page: 3, per_page: 10, total: 21, from: 11, to: 20 },
  filters: {},
  options: { categories: ["Edukasi"], locations: ["RW 04"] },
};
const list = { success: true, message: "ok", data: { articles: [dto] }, meta };

function stubFetch(body, status = 200) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), { status });
  };
  return calls;
}

test.beforeEach(() => {
  process.env.API_BASE_URL = "https://api.test/api";
});

test("fetchPublicArticles meneruskan filter, tanpa token, tanpa penghitung", async () => {
  const calls = stubFetch(list);
  const res = await api.fetchPublicArticles({ q: "bakti", category: "Edukasi", page: 2, perPage: 10 });
  assert.equal(calls[0].url, "https://api.test/api/v1/public/articles?q=bakti&category=Edukasi&page=2&per_page=10");
  assert.equal(calls[0].init.headers.Authorization, undefined);
  assert.equal(res.pagination.lastPage, 3);
  assert.deepEqual(res.options.categories, ["Edukasi"]);
  assert.doesNotMatch(JSON.stringify(res), /clicks|shares|status/i);
});

test("fetchPublicArticleBySlug tidak di-cache (GET = klik), slug di-encode, 404 → null, galat lain dilempar", async () => {
  const calls = stubFetch(detail);
  const article = await api.fetchPublicArticleBySlug("a/b");
  assert.equal(calls[0].url, "https://api.test/api/v1/public/articles/a%2Fb");
  assert.equal(calls[0].init.cache, "no-store");
  assert.deepEqual(article.content, ["Satu.", "Dua."]);

  stubFetch({ message: "No query results" }, 404);
  assert.equal(await api.fetchPublicArticleBySlug("hilang"), null);
  stubFetch({ message: "x" }, 500);
  await assert.rejects(api.fetchPublicArticleBySlug("galat"), (e) => e instanceof ApiError && e.status === 500);
});

test("sharePublicArticle POST ke /share dan tidak mengembalikan angka", async () => {
  const calls = stubFetch({ success: true, message: "ok", data: { share_count: 3, shares_count: 3 }, meta: [] });
  assert.equal(await api.sharePublicArticle("kerja-bakti"), undefined);
  assert.equal(calls[0].url, "https://api.test/api/v1/public/articles/kerja-bakti/share");
  assert.equal(calls[0].init.method, "POST");
});

test("fetchAdminArticles mengirim Bearer, status, sort, dan memetakan ringkasan", async () => {
  const calls = stubFetch(list);
  const res = await api.fetchAdminArticles({ status: "draft", sort: "most_clicked" }, "tok");
  assert.equal(calls[0].url, "https://api.test/api/v1/admin/articles?status=draft&sort=most_clicked");
  assert.equal(calls[0].init.headers.Authorization, "Bearer tok");
  assert.equal(res.summary.totalClicks, 5);
  assert.equal(res.articles[0].clicksCount, 5);
});

test("fetchAdminArticleById melempar 401 dan 404 apa adanya", async () => {
  for (const status of [401, 404]) {
    stubFetch({ message: "x" }, status);
    await assert.rejects(api.fetchAdminArticleById(7, "tok"), (e) => e.status === status);
  }
});

test("createAdminArticleApi mengirim multipart apa adanya tanpa Content-Type manual; 422 membawa field", async () => {
  const form = new FormData();
  form.set("title", "T");
  const calls = stubFetch(detail, 201);
  assert.equal((await api.createAdminArticleApi(form, "tok")).id, 7);
  assert.equal(calls[0].init.body, form);
  assert.equal(calls[0].init.headers["Content-Type"], undefined);

  stubFetch({ message: "x", errors: { cover_image: ["x"] } }, 422);
  await assert.rejects(api.createAdminArticleApi(form, "tok"), (e) => "cover_image" in e.fieldErrors);
});

test("updateAdminArticleApi memakai POST + _method=PATCH tanpa mengubah FormData pemanggil", async () => {
  const form = new FormData();
  form.set("title", "Baru");
  form.append("gallery_images[]", new File(["a"], "a.png"));
  form.append("gallery_images[]", new File(["b"], "b.png"));
  const calls = stubFetch(detail);
  await api.updateAdminArticleApi(7, form, "tok");
  const { method, body } = calls[0].init;
  assert.equal(calls[0].url, "https://api.test/api/v1/admin/articles/7");
  assert.equal(method, "POST");
  assert.equal(body.get("_method"), "PATCH");
  assert.equal(body.getAll("gallery_images[]").length, 2);
  assert.equal(form.has("_method"), false);
});

test("deleteAdminArticleApi memakai DELETE", async () => {
  const calls = stubFetch({ success: true, message: "ok", data: null, meta: [] });
  await api.deleteAdminArticleApi(7, "tok");
  assert.equal(calls[0].init.method, "DELETE");
});
