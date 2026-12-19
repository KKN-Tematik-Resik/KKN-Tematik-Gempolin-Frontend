import test from "node:test";
import assert from "node:assert/strict";
import {
  clampAdminPage,
  filterAndSortAdmins,
  getAdminPageTokens,
  parseAdminSort,
} from "./admin-table-utils.ts";

test("sort URL hanya meneruskan kolom yang tersedia di tabel", () => {
  assert.equal(parseAdminSort("username"), "username");
  assert.equal(parseAdminSort("name"), "name");
  assert.equal(parseAdminSort("created_at"), "created_at");
  assert.equal(parseAdminSort("email"), "created_at");
  assert.equal(parseAdminSort(["name", "username"]), "created_at");
  assert.equal(parseAdminSort(undefined), "created_at");
});

const makeAdmin = (overrides) => ({
  id: 1,
  name: "Budi Santoso",
  username: "budi.santoso",
  email: "budi@gempolsari.id",
  role: "admin",
  is_active: true,
  created_at: "2026-12-01T08:00:00Z",
  updated_at: "2026-12-01T08:00:00Z",
  kelurahan: "Gempolsari",
  last_login_at: null,
  ...overrides,
});

test("Terbaru Dibuat membalik urutan tanggal naik dari server setelah filter", () => {
  const admins = [
    makeAdmin({ id: 1, created_at: "2026-12-01T08:00:00Z" }),
    makeAdmin({ id: 2, created_at: "2026-12-02T08:00:00Z" }),
    makeAdmin({ id: 3, created_at: "2026-12-03T08:00:00Z", is_active: false }),
  ];
  const rows = filterAndSortAdmins(admins, { search: "budi", statusFilter: "aktif", sort: "created_at" });
  assert.deepEqual(rows.map((admin) => admin.id), [2, 1]);
});

test("filterAndSortAdmins menyaring pencarian, status, dan mengurutkan sesuai sort", () => {
  const admins = [
    makeAdmin({
      id: 1,
      name: "Citra Dewi",
      username: "citra.dewi",
      is_active: true,
      created_at: "2026-12-01T08:00:00Z",
    }),
    makeAdmin({
      id: 2,
      name: "Andi Pratama",
      username: "andi.p",
      is_active: false,
      created_at: "2026-12-10T08:00:00Z",
    }),
    makeAdmin({
      id: 3,
      name: "Budi Santoso",
      username: "budi.s",
      is_active: true,
      created_at: "2026-12-05T08:00:00Z",
    }),
  ];

  // Default created_at -> terbaru di atas
  const byNewest = filterAndSortAdmins(admins, {
    search: "",
    statusFilter: "all",
    sort: "created_at",
  });
  assert.deepEqual(
    byNewest.map((a) => a.id),
    [2, 3, 1],
  );

  // Urutkan nama A-Z
  const byName = filterAndSortAdmins(admins, {
    search: "",
    statusFilter: "all",
    sort: "name",
  });
  assert.deepEqual(
    byName.map((a) => a.name),
    ["Andi Pratama", "Budi Santoso", "Citra Dewi"],
  );

  // Urutkan username A-Z
  const byUsername = filterAndSortAdmins(admins, {
    search: "",
    statusFilter: "aktif",
    sort: "username",
  });
  assert.deepEqual(
    byUsername.map((a) => a.username),
    ["budi.s", "citra.dewi"],
  );

  // Pencarian cocok dengan email/username/nama (case-insensitive)
  const searched = filterAndSortAdmins(admins, {
    search: "ANDI",
    statusFilter: "nonaktif",
    sort: "created_at",
  });
  assert.deepEqual(
    searched.map((a) => a.id),
    [2],
  );
});

test("clampAdminPage menjepit halaman saat filter memperkecil hasil atau input invalid", () => {
  assert.equal(clampAdminPage(2, 15, 10), 2);
  assert.equal(clampAdminPage(3, 8, 10), 1);
  assert.equal(clampAdminPage(0, 15, 10), 1);
  assert.equal(clampAdminPage(Number.NaN, 15, 10), 1);
  assert.equal(clampAdminPage(2, 0, 10), 1);
});

test("getAdminPageTokens menghasilkan token elipsis unik tanpa duplikat", () => {
  assert.deepEqual(getAdminPageTokens(1, 3), [1, 2, 3]);
  assert.deepEqual(getAdminPageTokens(1, 7), [1, 2, 3, 4, "ellipsis-end", 7]);
  assert.deepEqual(getAdminPageTokens(4, 7), [
    1,
    "ellipsis-start",
    3,
    4,
    5,
    "ellipsis-end",
    7,
  ]);
  assert.deepEqual(getAdminPageTokens(7, 7), [
    1,
    "ellipsis-start",
    4,
    5,
    6,
    7,
  ]);
});
