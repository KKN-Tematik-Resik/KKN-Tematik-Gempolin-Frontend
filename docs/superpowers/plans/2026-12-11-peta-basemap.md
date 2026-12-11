# Pilihan Basemap Peta Partisipasi — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tambah 3 tombol basemap (Standar / Jalan / Satelit) + atribusi di pojok kiri atas peta partisipasi, dengan opacity poligon yang menyesuaikan basemap, plus tombol sembunyikan/tampilkan poligon.

**Architecture:** Konfigurasi basemap dan dua fungsi murni dipisah ke `basemaps.ts` (bisa dites `node:test`). `spatial-map-inner.tsx` menyimpan state `basemap` dan memakai ulang effect `setStyle` + `transformStyle` yang sudah ada untuk pergantian tema. Kontrol UI berada di komponen saudara `basemap-switcher.tsx` yang dirender di dalam kontainer peta, sehingga file halaman tidak berubah.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, MapLibre GL 6, Base UI `ToggleGroup` (`@/components/ui/toggle-group`), Tailwind v4, `node:test` (Node 26, type-stripping).

**Spec:** `docs/superpowers/specs/2026-12-11-peta-basemap-design.md`

**Branch:** `feat/public-map` (branch yang sudah ada, sudah di-fast-forward ke `dev` @ `5577bc3`). Jangan membuat branch baru.

## Global Constraints

- Hanya penyedia gratis tanpa API key: CARTO GL styles dan Esri World Imagery.
- URL persis:
  - Positron `https://basemaps.cartocdn.com/gl/positron-gl-style/style.json`
  - Dark Matter `https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json`
  - Voyager `https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json`
  - Esri `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
- Opacity isi poligon: `0.78` untuk Standar/Jalan, `0.5` untuk Satelit.
- Label tombol persis: `Standar`, `Jalan`, `Satelit`. Default `standar`, dan tidak disimpan setelah reload.
- Atribusi:
  - Standar/Jalan: `© CARTO · © OpenStreetMap contributors`
  - Satelit: `© Esri · Maxar · Earthstar Geographics`
- Posisi kontrol: pojok kiri atas kontainer peta (`top-3 start-3`).
- Dilarang mengubah `spatial-page-client.tsx`, `demografi-client.tsx`, `spatial-map-canvas.tsx`.
- AGENTS.md:
  - Tanpa `any` dan tanpa SVG inline.
  - Tanpa komponen bersarang.
  - Pakai logical properties (`start`/`end`, `ms`/`me`).
  - Setiap warna punya pasangan `dark:`.
  - Gabungkan class dengan `cn()` dari `@/utils`.
  - Dilarang menjalankan `npm run build`.
- Gerbang verifikasi: `npm run lint` dan `npx tsc --noEmit` harus nol error dan nol warning.

## Review Focus

1. **Ganti basemap saat filter kelas legenda aktif:** warna poligon tetap mengikuti filter, karena effect harus memakai `activeClassesRef`, bukan `items` mentah.
2. **Ganti tema saat basemap Jalan/Satelit:** basemap tidak kembali ke Standar, poligon tetap ada, dan warna garis ikut tema.
3. **Klik tombol basemap yang sudah aktif:** tombol tetap terpilih. `ToggleGroup` mengirim `[]` dan nilai kosong itu harus diabaikan.
4. **Klik basemap cepat berturut-turut (Jalan → Satelit → Standar) sebelum style selesai dimuat:** hasil akhirnya adalah basemap terakhir dengan poligon lengkap. Listener `style.load` lama dilepas di cleanup.
5. **Layar 360px:** kontrol kiri atas tidak menabrak tombol zoom kanan atas, dan atribusi tidak menutupi legenda di kedua halaman.
6. **Poligon disembunyikan saat kursor sedang di atas RT:**
   - Tooltip hilang seketika.
   - Setelah poligon ditampilkan lagi, tidak ada RT yang tersangkut dalam sorotan hover.
   - Saat poligon tersembunyi, klik di peta tidak membuka drawer.
7. **Poligon disembunyikan lalu basemap atau tema diganti:** poligon tetap tersembunyi, karena `setStyle` membangun ulang layer dengan `visibility` dari ref.

Butir 1–5 diverifikasi manual di Task 2 langkah 6. Butir 6–7 diverifikasi manual di Task 3 langkah 5.

---

### Task 1: Modul konfigurasi basemap

**Files:**
- Create: `src/app/peta-partisipasi/components/basemaps.ts`
- Test: `src/app/peta-partisipasi/components/basemaps.test.mjs`

**Interfaces:**
- Produces:
  ```ts
  export type BasemapId = "standar" | "jalan" | "satelit";
  export interface BasemapOption { id: BasemapId; label: string; attribution: string }
  export const BASEMAP_OPTIONS: readonly BasemapOption[];          // urutan: standar, jalan, satelit
  export function resolveBasemapStyle(id: BasemapId, isDark: boolean): string | StyleSpecification;
  export function getPolygonFillOpacity(id: BasemapId): number;
  ```
  `StyleSpecification` di-import sebagai `import type` dari `maplibre-gl`, supaya bisa dihapus oleh type-stripping Node.

- [ ] **Step 1: Tulis test yang gagal**

Pola file mengikuti `src/lib/article-service.test.mjs` (`node:test` + `node:assert/strict`). Impor langsung dengan `await import("./basemaps.ts")`, tanpa alias `@/`.

```js
test("standar mengikuti tema", () => {
  assert.equal(resolveBasemapStyle("standar", false), "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json");
  assert.equal(resolveBasemapStyle("standar", true), "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json");
});
test("jalan selalu voyager", () => {
  for (const dark of [false, true])
    assert.equal(resolveBasemapStyle("jalan", dark), "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json");
});
test("satelit adalah style raster esri, tidak bergantung tema", () => {
  const s = resolveBasemapStyle("satelit", false);
  assert.equal(s.version, 8);
  const [src] = Object.values(s.sources);
  assert.equal(src.type, "raster");
  assert.equal(src.tiles[0], "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}");
  assert.equal(s.layers.length, 1);
  assert.equal(s.layers[0].type, "raster");
  assert.deepEqual(resolveBasemapStyle("satelit", true), s);
});
test("opacity poligon per basemap", () => {
  assert.equal(getPolygonFillOpacity("standar"), 0.78);
  assert.equal(getPolygonFillOpacity("jalan"), 0.78);
  assert.equal(getPolygonFillOpacity("satelit"), 0.5);
});
test("opsi tombol dan atribusi", () => {
  assert.deepEqual(BASEMAP_OPTIONS.map((o) => o.label), ["Standar", "Jalan", "Satelit"]);
  assert.ok(BASEMAP_OPTIONS.every((o) => o.attribution.length > 0));
  assert.match(BASEMAP_OPTIONS.find((o) => o.id === "satelit").attribution, /Esri/);
});
```

- [ ] **Step 2: Jalankan dan pastikan gagal**

Run: `node --test src/app/peta-partisipasi/components/basemaps.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` untuk `basemaps.ts`)

- [ ] **Step 3: Implementasi `basemaps.ts`**

Pindahkan konstanta `CARTO_POSITRON` dan `CARTO_DARK_MATTER` dari `spatial-map-inner.tsx` ke file ini, lalu tambahkan Voyager dan Esri.

Style satelit adalah objek konstan:
- `{ version: 8, sources: { "esri-imagery": { type: "raster", tiles: [ESRI_URL], tileSize: 256, maxzoom: 19, attribution } }, layers: [{ id: "esri-imagery", type: "raster", source: "esri-imagery" }] }`
- Tidak memakai `glyphs`, karena layer RT tidak punya teks.

Nilai URL, opacity, label, dan atribusi diambil dari Global Constraints.

- [ ] **Step 4: Jalankan test dan pastikan lulus**

Run: `node --test src/app/peta-partisipasi/components/basemaps.test.mjs`
Expected: `pass 5`, `fail 0`

- [ ] **Step 5: Commit**

```bash
git add src/app/peta-partisipasi/components/basemaps.ts src/app/peta-partisipasi/components/basemaps.test.mjs
git commit -m "feat(peta): konfigurasi basemap standar, jalan, dan satelit"
```

---

### Task 2: Pemilih basemap di peta

**Files:**
- Create: `src/app/peta-partisipasi/components/basemap-switcher.tsx`
- Modify: `src/app/peta-partisipasi/components/spatial-map-inner.tsx` (nomor baris per commit `5577bc3`: konstanta di baris 46–49, `getCustomLayers` 51–103, `addMapLayers` 106–120, init 189–205, effect tema 339–384, JSX 386–393)

**Interfaces:**
- Consumes: `BasemapId`, `BASEMAP_OPTIONS`, `resolveBasemapStyle`, `getPolygonFillOpacity` dari Task 1.
- Produces:
  ```ts
  // basemap-switcher.tsx
  export interface BasemapSwitcherProps { value: BasemapId; onChange: (id: BasemapId) => void }
  export default function BasemapSwitcher(props: BasemapSwitcherProps): React.JSX.Element;
  // spatial-map-inner.tsx (internal)
  function getCustomLayers(isDark: boolean, fillColor: unknown[], fillOpacity: number): LayerSpecification[];
  function addMapLayers(map: MapLibreMap, isDark: boolean, fillColor: unknown[], fillOpacity: number): void;
  ```

- [ ] **Step 1: Buat `basemap-switcher.tsx`**

Komponen ini memakai `"use client"`.
- Isinya kolom `flex flex-col items-start gap-1`.
- **Grup tombol:** `ToggleGroup` dengan `variant="outline"`, `size="xs"`, `spacing={0}`, `aria-label="Pilih peta dasar"`, `value={[value]}`. Latar `bg-white/95 dark:bg-gray-900/95`, `rounded-lg`, `shadow-theme-xs`.
  - Satu `ToggleGroupItem` per `BASEMAP_OPTIONS`, dengan `key={o.id}` dan `value={o.id}`.
- **`onValueChange`:** cari opsi dengan `BASEMAP_OPTIONS.find((o) => o.id === groupValue[0])`, lalu panggil `onChange(opsi.id)` hanya jika ketemu. Nilai `[]` (klik tombol aktif) diabaikan.
- **Atribusi:** `<p>` berisi atribusi opsi aktif, dengan gaya `rounded bg-white/80 px-1.5 text-[10px] text-gray-600 dark:bg-gray-900/80 dark:text-gray-300`. Gaya ini mengikuti ukuran teks tooltip di `spatial-map-inner.tsx`.

- [ ] **Step 2: Parameter opacity di layer**

- Tambahkan parameter `fillOpacity: number` ke `getCustomLayers`, lalu ganti `"fill-opacity": 0.78` dengan `fillOpacity`.
- Tambahkan parameter yang sama ke `addMapLayers` dan teruskan ke `getCustomLayers`.
- Hapus konstanta CARTO lokal dan impor dari `./basemaps`.

- [ ] **Step 3: State basemap dan effect gaya**

Di `SpatialMapInner`:
- **State:** `const [basemap, setBasemap] = useState<BasemapId>("standar")`, plus `basemapRef` dengan pola yang sama seperti `isDarkRef`.
- **Init:** `style: resolveBasemapStyle(basemapRef.current, initialIsDark)`. Di handler `load`, panggil `addMapLayers(map, isDark, fillColor, getPolygonFillOpacity(basemapRef.current))`.
- **Effect tema (baris 339–384):** dependency menjadi `[isDark, basemap]`.
  - `setStyle(resolveBasemapStyle(basemap, isDark), …)`.
  - `getCustomLayers(isDark, fillColor, getPolygonFillOpacity(basemap))` di `transformStyle`.
  - `onStyleLoad` meneruskan opacity yang sama.
  - Logika `visibleItems` dan cleanup `map.off` tetap seperti sekarang.

- [ ] **Step 4: Render kontrol**

Di JSX, setelah `<div ref={containerRef} …/>`, tambahkan:

```tsx
<div className="absolute top-3 start-3 z-10">
  <BasemapSwitcher value={basemap} onChange={setBasemap} />
</div>
```

`z-10` dipakai supaya kontrol tetap di bawah tooltip (`z-30`).

- [ ] **Step 5: Gerbang statis**

Run: `npm run lint && npx tsc --noEmit && node --test src/app/peta-partisipasi/components/basemaps.test.mjs`
Expected: lint nol warning/error, tsc tanpa output, test `fail 0`

- [ ] **Step 6: Verifikasi manual di browser**

Jalankan `npm run dev`, lalu buka `/peta-partisipasi` dan `/admin/demografi`. Periksa:
- **Ketiga basemap:** tiap basemap tampil, dan atribusi berganti sesuai basemap.
- **Opacity Satelit:** poligon terlihat lebih transparan.
- **Butir Review Focus 1–5:**
  - filter legenda, lalu ganti basemap;
  - ganti tema saat Satelit;
  - klik tombol yang sudah aktif;
  - klik cepat berturut-turut;
  - viewport 360px.
- **Fitur lama:** hover tooltip dan klik RT (drawer) tetap berfungsi di setiap basemap.

- [ ] **Step 7: Commit**

```bash
git add src/app/peta-partisipasi/components/basemap-switcher.tsx src/app/peta-partisipasi/components/spatial-map-inner.tsx
git commit -m "feat(peta): pemilih basemap standar, jalan, dan satelit di peta partisipasi"
```

---

### Task 3: Tombol sembunyikan/tampilkan poligon

**Files:**
- Modify: `src/app/peta-partisipasi/components/basemap-switcher.tsx`
- Modify: `src/app/peta-partisipasi/components/spatial-map-inner.tsx`

**Interfaces:**
- Consumes: `BasemapSwitcher`, `getCustomLayers`, `addMapLayers` dari Task 2.
- Produces:
  ```ts
  export interface BasemapSwitcherProps {
    value: BasemapId;
    onChange: (id: BasemapId) => void;
    polygonsVisible: boolean;
    onTogglePolygons: (visible: boolean) => void;
  }
  function getCustomLayers(isDark: boolean, fillColor: unknown[], fillOpacity: number, visible: boolean): LayerSpecification[];
  function addMapLayers(map: MapLibreMap, isDark: boolean, fillColor: unknown[], fillOpacity: number, visible: boolean): void;
  ```

- [ ] **Step 1: Visibilitas di layer**

- Tambahkan parameter `visible: boolean` ke `getCustomLayers`. Keempat layer (`rt-fill`, `rt-line`, `rt-fill-hover`, `rt-line-hover`) mendapat `layout: { visibility: visible ? "visible" : "none" }`.
- Teruskan parameter yang sama lewat `addMapLayers`.
- Layer yang tersembunyi tidak memicu event `mousemove`/`click` MapLibre, sehingga tooltip dan drawer otomatis nonaktif tanpa logika tambahan.

- [ ] **Step 2: State poligon dan hover yang bisa direset**

Di `SpatialMapInner`:
- **State:** `const [polygonsVisible, setPolygonsVisible] = useState(true)`, plus `polygonsVisibleRef` dengan pola yang sama seperti `isDarkRef`.
- **Ref hover:** pindahkan variabel lokal `hoveredFeatureId` di handler `load` menjadi `hoveredIdRef = useRef<string | number | null>(null)`. Dengan begitu handler toggle bisa meresetnya.
- **Init (`load`) dan effect gaya (`setStyle`/`transformStyle`/`onStyleLoad`):** teruskan `polygonsVisibleRef.current` sebagai `visible`.
- **Handler toggle:**
  ```ts
  const handleTogglePolygons = (visible: boolean) => {
    setPolygonsVisible(visible);
    polygonsVisibleRef.current = visible;
    const map = mapRef.current;
    if (!map) return;
    for (const id of [FILL_LAYER_ID, LINE_LAYER_ID, HOVER_LAYER_ID, HOVER_LINE_LAYER_ID]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    }
    if (!visible) {
      map.removeFeatureState({ source: SOURCE_ID }); // cegah RT tersangkut dalam sorotan hover
      hoveredIdRef.current = null;
      map.getCanvas().style.cursor = "";
      setHoverTooltip(null);
    }
  };
  ```

- [ ] **Step 3: Tombol mata di `BasemapSwitcher`**

- Bungkus `ToggleGroup` dan tombol baru dalam satu baris `flex items-center gap-2`. Atribusi tetap di bawahnya.
- Tombol memakai `Toggle` dari `@/components/ui/toggle` dengan `variant="outline"`, `size="icon-xs"`, latar `bg-white/95 dark:bg-gray-900/95`, `shadow-theme-xs`, `pressed={polygonsVisible}`, dan `onPressedChange={onTogglePolygons}`.
- `aria-label` berganti sesuai status: `"Sembunyikan poligon RT"` saat tampil, `"Tampilkan poligon RT"` saat tersembunyi.
- Ikon diambil dari `@/icons`: `EyeIcon` saat tampil, `EyeCloseIcon` saat tersembunyi.
- Di `spatial-map-inner.tsx`, kirim `polygonsVisible={polygonsVisible}` dan `onTogglePolygons={handleTogglePolygons}`.

- [ ] **Step 4: Gerbang statis**

Run: `npm run lint && npx tsc --noEmit && node --test src/app/peta-partisipasi/components/basemaps.test.mjs`
Expected: lint nol warning/error, tsc tanpa output, test `fail 0`

- [ ] **Step 5: Verifikasi manual di browser**

Di `/peta-partisipasi` dan `/admin/demografi`, periksa:
- **Toggle dasar:** sembunyikan lalu tampilkan poligon di setiap basemap. Lebar baris kontrol di 360px tetap tidak menabrak tombol zoom.
- **Review Focus butir 6:** sembunyikan poligon saat tooltip RT sedang tampil, klik area peta, lalu tampilkan lagi.
- **Review Focus butir 7:** saat poligon tersembunyi, ganti basemap lalu tema.

- [ ] **Step 6: Commit**

```bash
git add src/app/peta-partisipasi/components/basemap-switcher.tsx src/app/peta-partisipasi/components/spatial-map-inner.tsx
git commit -m "feat(peta): tombol sembunyikan dan tampilkan poligon RT"
```
