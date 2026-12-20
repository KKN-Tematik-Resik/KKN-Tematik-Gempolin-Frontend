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
import fs from "node:fs";

const fx = (name) =>
  JSON.parse(fs.readFileSync(path.resolve(srcRoot, "../tests/fixtures/api", name), "utf8"));
const s = await import("@/lib/api/report-schemas");
const svc = await import("./gempolin-service.ts");

const input = (compare = null) => ({
  summary: s.gempolinSummaryResponseSchema.parse(fx("public-gempolin-summary.json")),
  monthly: s.gempolinTrendResponseSchema.parse(fx("public-gempolin-trend.json")),
  daily: s.gempolinTrendResponseSchema.parse(
    fx("public-gempolin-trend-grain-daily-from-2026-11-01-to-2026-11-30.json"),
  ),
  byRegion: s.gempolinByRegionResponseSchema.parse(fx("public-gempolin-by-region-level-rt.json")),
  compare,
});

test("totals from summary fixture", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.totals.verifiedKg, 23357.935);
  assert.equal(ds.totals.processedKg, 23349.945);
  assert.equal(ds.totals.requestCount, 849);
  assert.equal(ds.totals.missingProcessedCount, 0);
});

test("monthly series", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.monthly.length, 7);
  assert.equal(ds.monthly[0].periode, "2026-05");
  assert.equal(ds.monthly[0].label, "Mei 2026");
  assert.equal(ds.monthly[0].totalRequest, 14);
  assert.equal(ds.monthly[0].totalTerolah, 679.2);
});

test("daily from daily trend fixture", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.deepEqual(ds.daily[0], {
    tanggal: "2026-11-02",
    requestCount: 10,
    beratTerolah: 339.57,
    beratVerifikasi: 339.57,
  });
});

test("per RT rows", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.perRt.length, 67);
  const r = ds.perRt[0];
  assert.match(r.rwNama, /^RW \d{2}$/);
  assert.match(r.rtNama, /^RT \d{2}$/);
  // API belum mengirim komposisi per RT: kolom tetap ada, nilainya null ("—" di tabel).
  assert.equal(r.organikKg, null);
  assert.equal(r.anorganikKg, null);
  assert.equal(r.residuKg, null);
});

test("composition category mapping", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.composition.length, 1);
  assert.equal(ds.composition[0].jenis, "organik");
  assert.equal(ds.composition[0].persentase, 100);
});

test("no periode gives null comparison and full label", () => {
  const ds = svc.buildGempolinDataset(input(), null, null);
  assert.equal(ds.comparison, null);
  assert.equal(ds.periode, null);
  assert.ok(ds.periodeLabel.startsWith("Seluruh periode"));
});

test("periode and bandingkan give comparison", () => {
  const compare = s.gempolinCompareResponseSchema.parse(fx("admin-gempolin-compare.json"));
  const ds = svc.buildGempolinDataset(input(compare), "2026-11", "2026-10");
  assert.equal(ds.periodeLabel, "November 2026");
  assert.equal(ds.comparison.bandingkan, "2026-10");
  assert.equal(ds.comparison.other.requestCount, 700);
  assert.equal(ds.comparison.main.requestCount, 849);
});

test("selected bandingkan survives a compare response without data", () => {
  const compare = s.gempolinCompareResponseSchema.parse({
    success: true,
    message: "ok",
    data: null,
    meta: {},
  });
  const ds = svc.buildGempolinDataset(input(compare), "2026-11", "2026-10");
  assert.equal(ds.bandingkan, "2026-10");
  assert.equal(ds.comparison, null);
  assert.ok(ds.monthOptions.some((m) => m.periode === "2026-10"));
});

test("parseGempolinParams validates months and jenis", () => {
  assert.deepEqual(
    svc.parseGempolinParams({ periode: "2026-11", bandingkan: "2026-10", jenis: "Organik" }),
    {
      periode: "2026-11",
      bandingkan: "2026-10",
      jenis: "Organik",
    },
  );
  assert.deepEqual(svc.parseGempolinParams({ periode: "2026-13", bandingkan: "x", jenis: "all" }), {
    periode: null,
    bandingkan: null,
    jenis: null,
  });
  // bandingkan tanpa periode tidak berarti
  assert.deepEqual(svc.parseGempolinParams({ bandingkan: "2026-10" }), {
    periode: null,
    bandingkan: null,
    jenis: null,
  });
});

const compose = (rows) => {
  const raw = fx("public-gempolin-summary.json");
  raw.data.composition = rows.map(([category, kg, percent], i) => ({
    waste_type: `jenis-${i}`,
    category,
    request_count: 1,
    processed_request_count: 1,
    verified_weight_kg: kg,
    processed_weight_kg: kg,
    missing_processed_request_count: 0,
    verified_weight_percent: percent,
    processed_weight_percent: percent,
    request_percent: null,
  }));
  const summary = s.gempolinSummaryResponseSchema.parse(raw);
  return svc.buildGempolinDataset({ ...input(), summary }, null, null).composition;
};

test("composition merges waste types sharing a category", () => {
  assert.deepEqual(
    compose([
      ["non_organik", "0.100", 10],
      ["organik", "0.700", 70],
      ["non_organik", "0.200", 20],
    ]),
    [
      { jenis: "anorganik", label: "Anorganik (berat terolah)", totalTerolah: 0.3, persentase: 30 },
      { jenis: "organik", label: "Organik (berat terolah)", totalTerolah: 0.7, persentase: 70 },
    ],
  );
});

test("three rows of 33.33% in one category make 100%", () => {
  const [row] = compose(Array(3).fill(["organik", "10.000", 33.33]));
  assert.equal(row.totalTerolah, 30);
  assert.equal(row.persentase, 100);
});

test("tiny weights are not lost to per-row rounding", () => {
  const [row] = compose(Array(3).fill(["organik", "0.0004", 33.33]));
  assert.equal(row.totalTerolah, 0.0012);
  assert.equal(row.persentase, 100);
});

test("zero total weight gives null percentage, real zero stays 0 kg (BR-07)", () => {
  assert.deepEqual(compose([["organik", "0.000", null]]), [
    { jenis: "organik", label: "Organik (berat terolah)", totalTerolah: 0, persentase: null },
  ]);
});

test("empty API data does not crash and yields empty lists", () => {
  const empty = (res) => ({ ...res, data: null });
  const base = input();
  const ds = svc.buildGempolinDataset(
    {
      summary: empty(base.summary),
      monthly: empty(base.monthly),
      daily: empty(base.daily),
      byRegion: empty(base.byRegion),
      compare: empty(s.gempolinCompareResponseSchema.parse(fx("admin-gempolin-compare.json"))),
    },
    "2026-11",
    "2026-10",
  );
  assert.deepEqual([ds.monthly, ds.daily, ds.perRt, ds.composition], [[], [], [], []]);
  assert.equal(ds.comparison, null);
  assert.equal(ds.totals, null); // BR-07: bukan 0 kg
});

test("BR-07: source available:false gives null totals and empty series; real zero stays 0", () => {
  const off = (res) => ({ ...res, meta: { ...res.meta, source: { ...res.meta.source, available: false } } });
  const base = input();
  const ds = svc.buildGempolinDataset(
    { ...base, summary: off(base.summary), monthly: off(base.monthly), daily: off(base.daily), byRegion: off(base.byRegion) },
    null,
    null,
  );
  assert.equal(ds.totals, null);
  assert.deepEqual([ds.monthly, ds.daily, ds.perRt, ds.composition], [[], [], [], []]);

  const raw = fx("public-gempolin-summary.json");
  Object.assign(raw.data, { request_count: 0, processed_weight_kg: "0.000", verified_weight_kg: "0.000" });
  const zero = svc.buildGempolinDataset({ ...base, summary: s.gempolinSummaryResponseSchema.parse(raw) }, null, null);
  assert.equal(zero.totals.processedKg, 0);
  assert.equal(zero.totals.requestCount, 0);
});

test("wasteCategory treats non_organik and anorganik alike, unknown as null", () => {
  assert.equal(svc.wasteCategory("non_organik").jenis, "anorganik");
  assert.equal(svc.wasteCategory("anorganik").jenis, "anorganik");
  assert.equal(svc.wasteCategory("organik").jenis, "organik");
  assert.equal(svc.wasteCategory("b3"), null);
});

test("personal fields from the API never reach the dataset (BR-01)", () => {
  const raw = fx("public-gempolin-by-region-level-rt.json");
  Object.assign(raw.data.regions[0], { resident_name: "RAHASIA-NAMA", address: "RAHASIA-ALAMAT" });
  raw.data.regions[0].region.house_number = "RAHASIA-NOMOR";
  const byRegion = s.gempolinByRegionResponseSchema.parse(raw);
  const ds = svc.buildGempolinDataset({ ...input(), byRegion }, null, null);
  assert.ok(!JSON.stringify(ds).includes("RAHASIA"));
});

test("monthRange ends on the last day, including leap February", () => {
  assert.deepEqual(svc.monthRange("2028-02"), { from: "2028-02-01", to: "2028-02-29" });
  assert.deepEqual(svc.monthRange("2026-12"), { from: "2026-12-01", to: "2026-12-31" });
});

test("options response populates wasteTypeOptions and availability", () => {
  const options = s.gempolinOptionsResponseSchema.parse({
    success: true,
    message: "Data berhasil diperoleh",
    data: {
      filters: { waste_types: ["Organik", "Anorganik"] },
      capabilities: {
        waste_type_filter: { available: true },
        // kapabilitas yang tidak dipakai UI tidak boleh menggagalkan halaman
        processing_methods: { available: true, items: [], reason: null },
        request_statuses: { available: false, items: [], reason: "Belum tersedia" },
      },
    },
    meta: {},
  });
  const ds = svc.buildGempolinDataset({ ...input(), options }, null, null, "Organik");
  assert.equal(ds.jenisSampah, "Organik");
  assert.deepEqual(ds.wasteTypeOptions, ["Organik", "Anorganik"]);
  assert.equal(ds.wasteTypeFilterAvailable, true);
});

const optionsWith = (available, waste_types) =>
  s.gempolinOptionsResponseSchema.parse({
    success: true,
    message: "ok",
    data: { filters: { waste_types }, capabilities: { waste_type_filter: { available } } },
    meta: {},
  });

test("resolveWasteType only accepts values offered by the options endpoint", () => {
  const options = optionsWith(true, ["Organik", "Anorganik"]);
  assert.equal(svc.resolveWasteType("Organik", options), "Organik");
  assert.equal(svc.resolveWasteType("ngawur", options), null);
  assert.equal(svc.resolveWasteType(null, options), null);
  assert.equal(svc.resolveWasteType("Organik", optionsWith(false, ["Organik"])), null);
  assert.equal(svc.resolveWasteType("Organik", { ...options, data: null }), null);
});

test("monthOptions keeps the selected months when the filtered trend lacks them", () => {
  const all = input();
  const months = (ds) => ds.monthOptions.map((m) => m.periode);
  const full = svc.buildGempolinDataset(all, "2026-11", "2026-10");
  assert.deepEqual(months(full), full.monthly.map((m) => m.periode)); // tanpa duplikat

  const monthly = {
    ...all.monthly,
    data: { ...all.monthly.data, series: all.monthly.data.series.filter((p) => p.period === "2026-09") },
  };
  const ds = svc.buildGempolinDataset({ ...all, monthly }, "2026-11", "2026-08");
  assert.deepEqual(months(ds), ["2026-08", "2026-09", "2026-11"]);
  assert.equal(ds.monthOptions[2].label, "November 2026");
  assert.equal(ds.monthly.length, 1); // tabel riwayat tidak ikut ditambah
});

const compositionRes = (items) =>
  s.gempolinCompositionResponseSchema.parse({
    success: true,
    message: "ok",
    data: items && { total_verified_weight_kg: "0.000", unit: "kg", items },
    meta: {},
  });
const item = (waste_type, verified_weight_kg, percentage) => ({
  waste_type,
  verified_weight_kg,
  percentage,
});

test("composition endpoint wins, merges shared categories and labels verified weight", () => {
  const composition = compositionRes([
    item("Organik", "60.000", 60),
    item("Anorganik", "25.000", 25),
    item("non-organik", 5, 5),
    item("Popok", "10.000", 10),
  ]);
  const ds = svc.buildGempolinDataset({ ...input(), composition }, null, null);
  assert.deepEqual(ds.composition, [
    { jenis: "organik", label: "Organik (berat verifikasi)", totalTerolah: 60, persentase: 60 },
    { jenis: "anorganik", label: "Anorganik (berat verifikasi)", totalTerolah: 30, persentase: 30 },
    { jenis: "lainnya", label: "Lainnya (berat verifikasi)", totalTerolah: 10, persentase: 10 },
  ]);
});

test("composition takes the category from summary when the name does not tell", () => {
  const raw = fx("public-gempolin-summary.json");
  raw.data.composition[0].waste_type = "Sisa Dapur";
  const summary = s.gempolinSummaryResponseSchema.parse(raw);
  const composition = compositionRes([item("Sisa Dapur", "5.000", 100)]);
  const ds = svc.buildGempolinDataset({ ...input(), summary, composition }, null, null);
  assert.equal(ds.composition[0].jenis, "organik");
});

test("composition percentage null stays null (BR-07)", () => {
  const rows = (items) =>
    svc.buildGempolinDataset({ ...input(), composition: compositionRes(items) }, null, null)
      .composition;
  assert.equal(rows([item("Organik", "0.000", null)])[0].persentase, null);
  assert.equal(rows([item("Organik", "5.000", null)])[0].persentase, null);
});

test("composition falls back to summary when the endpoint has no data", () => {
  const expected = svc.buildGempolinDataset(input(), null, null).composition;
  for (const composition of [null, compositionRes(null), compositionRes([])]) {
    const ds = svc.buildGempolinDataset({ ...input(), composition }, null, null);
    assert.deepEqual(ds.composition, expected);
    assert.equal(ds.composition[0].totalTerolah, 23349.945);
    assert.equal(ds.composition[0].label, "Organik (berat terolah)");
  }
  const composition = compositionRes([item("Organik", "23357.935", 100)]);
  const [row] = svc.buildGempolinDataset({ ...input(), composition }, null, null).composition;
  assert.equal(row.label, "Organik (berat verifikasi)");
  assert.equal(row.totalTerolah, 23357.935);
});

test("composition follows the selected waste type even if the backend ignores it", () => {
  const composition = compositionRes([
    item("Organik", "60.000", 60),
    item("Anorganik", "40.000", 40),
  ]);
  const ds = svc.buildGempolinDataset({ ...input(), composition }, null, null, "Organik");
  assert.deepEqual(
    ds.composition.map((c) => [c.jenis, c.totalTerolah, c.persentase]),
    [["organik", 60, 100]],
  );
});

test("UI delta (utama - pembanding) is the inverse of delta_comparison_minus_main", async () => {
  const { calculateDelta } = await import("@/utils/calculations");
  const raw = fx("admin-gempolin-compare.json");
  const compare = s.gempolinCompareResponseSchema.parse(raw);
  const { main, other } = svc.buildGempolinDataset(input(compare), "2026-11", "2026-10").comparison;
  assert.equal(
    calculateDelta(main.requestCount, other.requestCount).absolute,
    -raw.data.delta_comparison_minus_main.request_count,
  );
});

test("compare with one side missing gives null comparison, not a crash", () => {
  for (const side of ["main", "comparison"]) {
    const raw = fx("admin-gempolin-compare.json");
    raw.data[side] = null;
    const compare = s.gempolinCompareResponseSchema.parse(raw);
    const ds = svc.buildGempolinDataset(input(compare), "2026-11", "2026-10");
    assert.equal(ds.comparison, null);
  }
});

const dailyBody = (data, meta = {}) =>
  s.gempolinDailyResponseSchema.parse({ success: true, message: "ok", data, meta });
const dailyRes = (series, meta) => dailyBody({ series }, meta);
const trendRows = () =>
  fx("public-gempolin-trend-grain-daily-from-2026-11-01-to-2026-11-30.json").data.series;

test("complete /daily series replaces the daily trend", () => {
  const rows = trendRows();
  rows[0].request_count = 99;
  const ds = svc.buildGempolinDataset({ ...input(), dailyReport: dailyRes(rows) }, null, null);
  assert.equal(ds.daily[0].requestCount, 99);
  assert.equal(ds.daily.length, rows.length);
});

test("missing, truncated or duplicated /daily series falls back to the daily trend", () => {
  const rows = trendRows();
  const expected = svc.buildGempolinDataset(input(), null, null).daily;
  const bad = [null, dailyRes([]), dailyRes(rows.slice(1)), dailyRes([...rows, rows[0]])];
  for (const dailyReport of bad) {
    const ds = svc.buildGempolinDataset({ ...input(), dailyReport }, null, null);
    assert.deepEqual(ds.daily, expected);
  }
});

// Tren satu tanggal (339,57 kg) vs /daily yang hanya memuat sebagian berat tanggal itu.
const oneDay = (row, meta) => {
  const base = input();
  const [trendRow] = trendRows();
  const daily = { ...base.daily, data: { ...base.daily.data, series: [base.daily.data.series[0]] } };
  const partial = { ...trendRow, processed_weight_kg: "1.500", verified_weight_kg: "1.500", ...row };
  return svc.buildGempolinDataset(
    { ...base, daily, dailyReport: dailyRes([partial], meta) },
    null,
    null,
  ).daily;
};

test("per-RT /daily page 1 of 2 on the same date keeps the trend weight", () => {
  const meta = { current_page: 1, last_page: 2, per_page: 1, total: 2 };
  const [day, ...rest] = oneDay({ rw: "01", rt: "01" }, meta);
  assert.equal(day.beratTerolah, 339.57);
  assert.equal(day.beratVerifikasi, 339.57);
  assert.equal(rest.length, 0);
});

test("each sign of a regional or partial /daily response is enough to reject it", () => {
  const region = { level: "rt", rw: "01", rt: "01", label: "RT 01 RW 01" };
  for (const row of [{ rw: "01" }, { rt: "01" }, { region }, { region: null }]) {
    assert.equal(oneDay(row)[0].beratTerolah, 339.57, JSON.stringify(row));
  }
  for (const page of [{ last_page: 2 }, { current_page: 2 }, { total: 2 }]) {
    assert.equal(oneDay({}, page)[0].beratTerolah, 339.57, JSON.stringify(page));
    assert.equal(oneDay({}, { pagination: page })[0].beratTerolah, 339.57, JSON.stringify(page));
  }
});

test("/daily without data.series or with unknown meta keeps the trend weight", () => {
  const base = input();
  const daily = { ...base.daily, data: { ...base.daily.data, series: [base.daily.data.series[0]] } };
  const items = [{ processed_on: "2026-11-02", rw: "01", rt: "01", processed_weight_kg: "1.500" }];
  const page = { current_page: 1, last_page: 2 };
  const partial = { ...trendRows()[0], processed_weight_kg: "1.500" };
  const bodies = [
    dailyBody({ items }, page),
    dailyBody(items, page),
    dailyBody(null, null),
    dailyRes([partial], null),
    dailyRes([partial], { last_page: "2" }),
  ];
  for (const dailyReport of bodies) {
    const ds = svc.buildGempolinDataset({ ...base, daily, dailyReport }, null, null);
    const rows = ds.daily.map((d) => [d.tanggal, d.beratTerolah]);
    assert.deepEqual(rows, [["2026-11-02", 339.57]], JSON.stringify(dailyReport));
  }
});

test("single-page /daily is used, with flat, nested or null pagination", () => {
  const page = { current_page: 1, last_page: 1, total: 1 };
  for (const meta of [{}, page, { pagination: page }, { pagination: null }]) {
    assert.equal(oneDay({}, meta)[0].beratTerolah, 1.5, JSON.stringify(meta));
  }
});

test("/daily dates must match a non-empty trend exactly", () => {
  const rows = trendRows();
  const extra = dailyRes([...rows, { ...rows[0], period: "2026-11-30" }]);
  const expected = svc.buildGempolinDataset(input(), null, null).daily;
  const withExtra = svc.buildGempolinDataset({ ...input(), dailyReport: extra }, null, null);
  assert.deepEqual(withExtra.daily, expected);
  const daily = { ...input().daily, data: null };
  const noTrend = svc.buildGempolinDataset({ ...input(), daily, dailyReport: dailyRes(rows) }, null, null);
  assert.deepEqual(noTrend.daily, []);
});
