import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

const s = await import("./schemas.ts");
const api = await import("./api.ts");
const base = {
  name: "Budi Santoso",
  username: "budi",
  email: "budi@contoh.id",
  password: "rahasia123",
  password_confirmation: "rahasia123",
  is_active: true,
};
const messageAt = (r, field) => r.error.issues.find((i) => i.path[0] === field)?.message;

test("username kurang dari 3 karakter ditolak", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, username: "ab" });
  assert.equal(messageAt(r, "username"), "Username minimal 3 karakter");
});

test("email kosong menjadi null", () => {
  const r = s.adminCreateSchema.parse({ ...base, email: "" });
  assert.equal(r.email, null);
});

test("email tidak valid ditolak dengan pesan ramah", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, email: "bukan-email" });
  assert.equal(messageAt(r, "email"), "Format email tidak valid");
});

test("konfirmasi kata sandi beda masuk ke path password_confirmation", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, password_confirmation: "lain12345" });
  assert.equal(messageAt(r, "password_confirmation"), "Konfirmasi kata sandi tidak cocok");
});

test("kata sandi kurang dari 8 karakter ditolak", () => {
  const r = s.adminCreateSchema.safeParse({ ...base, password: "pendek", password_confirmation: "pendek" });
  assert.equal(messageAt(r, "password"), "Kata sandi minimal 8 karakter");
});

test("update: password kosong lolos dan menjadi null", () => {
  const r = s.adminUpdateSchema.parse({ ...base, password: "", password_confirmation: "" });
  assert.equal(r.password, null);
  assert.equal(r.password_confirmation, null);
});

test("update: password terisi tetap divalidasi", () => {
  const r = s.adminUpdateSchema.safeParse({ ...base, password: "pendek", password_confirmation: "pendek" });
  assert.equal(messageAt(r, "password"), "Kata sandi minimal 8 karakter");
});

test("update: username dibuang dari output (BR-12)", () => {
  const r = s.adminUpdateSchema.parse({ ...base, password: "", password_confirmation: "" });
  assert.equal("username" in r, false);
});

test("admin list response membuang field tak dikenal", () => {
  const r = s.adminListResponseSchema.parse({
    success: true,
    message: "Daftar akun admin berhasil diperoleh.",
    data: {
      admins: [
        {
          id: 2,
          name: "Admin",
          username: "admin",
          email: null,
          role: "admin",
          is_active: true,
          created_at: "2026-12-01T00:00:00Z",
          updated_at: null,
          password_hash: "x",
        },
      ],
    },
  });
  assert.equal(r.data.admins[0].username, "admin");
  assert.equal(r.meta, undefined);
  assert.equal("password_hash" in r.data.admins[0], false);
});

test("admin: kelurahan & last_login_at opsional, terbaca bila backend mengirimnya", () => {
  const base = {
    id: 2,
    name: "Admin",
    username: "admin",
    email: null,
    role: "admin",
    is_active: true,
    created_at: null,
    updated_at: null,
  };
  const tanpa = s.adminSchema.parse(base);
  assert.equal(tanpa.kelurahan, undefined);
  assert.equal(tanpa.last_login_at, undefined);
  const dengan = s.adminSchema.parse({ ...base, kelurahan: "Gempolsari", last_login_at: "2026-12-10T03:00:00Z" });
  assert.equal(dengan.kelurahan, "Gempolsari");
  assert.equal(dengan.last_login_at, "2026-12-10T03:00:00Z");
});

const latestAdmin = {
  id: 2, name: "Admin", username: "admin", email: null, is_active: true,
  created_at: "2026-12-01T00:00:00Z", updated_at: null,
};
const dashboard = {
  admin_summary: { total_admins: 1, active_admins: 1, inactive_admins: 0 },
  session_summary: { active_sessions_count: 1, current_device: null, last_activity_at: null },
};

test("dashboard hanya memuat Gempolin dan demografi serta admin terbaru tanpa role", () => {
  const sources = JSON.parse(readFileSync(
    path.resolve(srcRoot, "../tests/fixtures/api/admin-sources-status.json"), "utf8",
  )).data.sources;
  sources[1].latest_attempt = null;
  const { data } = s.superadminDashboardResponseSchema.parse({
    data: {
      ...dashboard,
      admin_summary: { ...dashboard.admin_summary, latest_admins: [{ ...latestAdmin, password_hash: "x" }] },
      data_freshness_and_sources: [
        ...sources,
        { ...sources[0], active: { ...sources[0].active, dataset_type: "unknown" } },
      ],
    },
  });
  assert.deepEqual(data.admin_summary.latest_admins, [latestAdmin]);
  assert.deepEqual(data.data_freshness_and_sources, sources.slice(0, 2).map(({ code, name, active, latest_attempt }) => ({
    code,
    name,
    active: { available: active.available, published_at: active.published_at },
    latest_attempt: latest_attempt && { status: latest_attempt.status, received_at: latest_attempt.received_at },
  })));
});

test("dashboard mengabaikan bank sampah dengan active tidak lengkap atau null sebelum validasi", () => {
  const source = {
    code: "gempolin",
    name: "Gempolin",
    active: { available: false, dataset_type: "gempolin_recap" },
    latest_attempt: { status: "failed", received_at: null },
  };
  const { data } = s.superadminDashboardResponseSchema.parse({
    data: {
      ...dashboard,
      data_freshness_and_sources: [
        { code: "bank_sampah", active: { available: false } },
        source,
        { code: "bank_sampah", active: null },
      ],
    },
  });
  assert.deepEqual(data.data_freshness_and_sources, [{ ...source, active: { available: false } }]);
});

test("dashboard tetap menolak tipe field tampilan yang salah pada sumber terpilih", () => {
  const result = s.superadminDashboardResponseSchema.safeParse({
    data: {
      ...dashboard,
      data_freshness_and_sources: [{
        code: "demography",
        name: "Demografi",
        active: { available: "ya", dataset_type: "demography_snapshot" },
        latest_attempt: null,
      }],
    },
  });
  assert.equal(result.success, false);
});

test("dashboard lama tetap terbaca saat ringkasan baru belum tersedia", () => {
  const { data } = s.superadminDashboardResponseSchema.parse({ data: dashboard });
  assert.deepEqual(data.admin_summary.latest_admins, []);
  assert.deepEqual(data.data_freshness_and_sources, []);
});

function mockAdminApi(t, handler) {
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = "https://api.test/api";
  t.after(() => {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
  });
  return t.mock.method(globalThis, "fetch", handler);
}

test("direktori memuat semua halaman untuk filter lokal hanya jika ada paginasi", async (t) => {
  const request = mockAdminApi(t, async (url) => {
    const params = new URL(url).searchParams;
    const page = Number(params.get("page") ?? 1);
    const admin = { ...latestAdmin, role: "admin", id: page };
    const meta = { current_page: page, last_page: 3, per_page: 1, total: 3 };
    return Response.json({ data: { admins: [admin] }, meta: params.has("sort") ? meta : undefined });
  });
  const directory = await api.getAdminDirectory("token", "name");
  assert.equal(directory.total, 3);
  assert.deepEqual(directory.admins.map((admin) => admin.id), [1, 2, 3]);
  assert.ok(request.mock.calls.every(({ arguments: [url] }) => new URL(url).searchParams.get("sort") === "name"));
  const legacy = await api.getAdminDirectory("token", "");
  assert.equal(legacy.total, undefined);
  assert.equal(legacy.admins.length, 1);
  assert.equal(request.mock.callCount(), 4);
});

test("daftar admin meneruskan sort dan membaca total server, detail selalu segar", async (t) => {
  const admin = { ...latestAdmin, role: "admin" };
  const meta = { current_page: 2, last_page: 2, per_page: 10, total: 11 };
  const detail = { ...admin, name: "Nama baru" };
  const request = mockAdminApi(t, async (url) =>
    Response.json(url.endsWith("/2")
      ? { data: { admin: detail } }
      : { data: { admins: [admin] }, meta }),
  );
  assert.deepEqual(await api.getAdmins("token", "username", 2), { admins: [admin], meta });
  assert.deepEqual(await api.getAdminDetail("token", 2), detail);
  const calls = request.mock.calls.map((call) => call.arguments);
  assert.equal(calls[0][0], "https://api.test/api/v1/superadmin/admins?sort=username&page=2");
  assert.equal(calls[1][0], "https://api.test/api/v1/superadmin/admins/2");
  for (const [, init] of calls) {
    assert.equal(init.method, "GET");
    assert.equal(init.headers.Authorization, "Bearer token");
    assert.equal(init.cache, "no-store");
  }
});
