import assert from "node:assert/strict";
import test from "node:test";
import { adminArticleFilters, publicArticleFilters } from "./article-filters.ts";

test("daftar publik hanya mengirim parameter publik dan selalu meminta 10 artikel", () => {
  assert.deepEqual(
    publicArticleFilters({
      q: [" Kegiatan ", "lain"],
      category: "Edukasi",
      location: "RW 01",
      page: "12",
      perPage: "100",
      status: "draft",
      sort: "most_clicked",
    }),
    { q: "Kegiatan", category: "Edukasi", location: "RW 01", page: 12, perPage: 10 },
  );
});

test("filter admin menerima status dan pengurutan yang didukung API", () => {
  for (const status of ["draft", "published"]) {
    const filters = adminArticleFilters({ status, sort: "most_clicked", page: "2" });
    assert.equal(filters.status, status);
    assert.equal(filters.sort, "most_clicked");
    assert.equal(filters.page, 2);
    assert.equal(filters.perPage, 10);
  }
});

test("parameter kosong atau tidak valid memakai nilai awal", () => {
  for (const page of [undefined, "0", "-4", "1.5", "NaN", "9007199254740992"]) {
    const filters = adminArticleFilters({ q: "  ", page, status: "archived", sort: "random" });
    assert.equal(filters.page, 1);
    assert.equal(filters.q, undefined);
    assert.equal(filters.status, undefined);
    assert.equal(filters.sort, "latest");
  }
});
