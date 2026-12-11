import assert from "node:assert/strict";
import test from "node:test";

const { BASEMAP_OPTIONS, getPolygonFillOpacity, resolveBasemapStyle } =
  await import("./basemaps.ts");

const ESRI_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

test("standar mengikuti tema", () => {
  assert.equal(
    resolveBasemapStyle("standar", false),
    "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  );
  assert.equal(
    resolveBasemapStyle("standar", true),
    "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  );
});

test("jalan selalu voyager", () => {
  for (const dark of [false, true]) {
    assert.equal(
      resolveBasemapStyle("jalan", dark),
      "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
    );
  }
});

test("satelit adalah style raster esri, diredupkan di mode gelap", () => {
  const light = resolveBasemapStyle("satelit", false);
  const dark = resolveBasemapStyle("satelit", true);
  for (const style of [light, dark]) {
    assert.equal(style.version, 8);
    const [source] = Object.values(style.sources);
    assert.equal(source.type, "raster");
    assert.equal(source.tiles[0], ESRI_URL);
    assert.equal(style.layers.length, 1);
    assert.equal(style.layers[0].type, "raster");
  }
  assert.equal(light.layers[0].paint["raster-brightness-max"], 1);
  assert.ok(dark.layers[0].paint["raster-brightness-max"] < 1);
  // Objek konstan: effect peta membandingkan style dengan ===
  assert.equal(resolveBasemapStyle("satelit", true), dark);
});

test("opacity poligon per basemap", () => {
  assert.equal(getPolygonFillOpacity("standar"), 0.78);
  assert.equal(getPolygonFillOpacity("jalan"), 0.78);
  assert.equal(getPolygonFillOpacity("satelit"), 0.5);
});

test("opsi tombol dan atribusi", () => {
  assert.deepEqual(
    BASEMAP_OPTIONS.map((o) => o.label),
    ["Standar", "Jalan", "Satelit"],
  );
  assert.ok(BASEMAP_OPTIONS.every((o) => o.attribution.length > 0));
  assert.match(
    BASEMAP_OPTIONS.find((o) => o.id === "satelit").attribution,
    /Esri/,
  );
});
