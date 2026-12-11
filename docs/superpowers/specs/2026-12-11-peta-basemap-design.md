# Desain: Pilihan Basemap & Sembunyikan Poligon pada Peta Partisipasi

**Tanggal:** 2026-12-11 · **Ukuran:** perubahan kecil · **Status:** disetujui

## Intent

Pengguna peta partisipasi ingin bisa mengganti peta dasar (basemap) seperti pada situs referensi
`gempolin-gempolsari.netlify.app` (Gelap / OpenStreetMap / Satelit), agar lokasi RT mudah dikenali
dari jalan atau citra udara. Halaman, filter, legenda, poligon, tooltip, dan rapor RT **tidak berubah**.

## Goals

- 3 tombol basemap di peta:
  - **Standar** (default): ikut tema website, yaitu CARTO Positron (terang) dan Dark Matter (gelap). Sama persis dengan perilaku sekarang.
  - **Jalan**: CARTO Voyager (`https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json`).
  - **Satelit**: Esri World Imagery raster (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`).
- Opacity isi poligon menyesuaikan basemap: **0.78** untuk Standar/Jalan, **0.5** untuk Satelit.
- Tombol sembunyikan/tampilkan poligon (ikon `EyeIcon` / `EyeCloseIcon`). Saat disembunyikan, tooltip hover dan klik RT ikut nonaktif.
- Atribusi teks kecil di bawah tombol, sesuai basemap aktif.

## Non-goals

- Label RT permanen, panel statistik, dan slider opacity dari situs referensi.
- Menyimpan pilihan basemap/poligon. Setelah reload, peta kembali ke Standar dengan poligon tampil.
- Mengubah file halaman (`spatial-page-client.tsx`, `demografi-client.tsx`).

## Anti-goals

- **Tidak boleh memakai penyedia berbayar atau yang butuh API key** (Google, MapTiler, Mapbox, Bing, Stadia).
- Tidak boleh menutupi legenda atau tombol zoom di halaman mana pun.

## Constraints

- Peta dipakai di `/peta-partisipasi` (legenda kanan bawah) dan `/admin/demografi` (legenda kiri bawah). Tombol zoom MapLibre ada di kanan atas. **Pojok kiri atas** adalah satu-satunya pojok yang kosong di kedua halaman, jadi kontrol ditaruh di sana.
- Aturan AGENTS.md: dilarang SVG inline (pakai `@/icons`), dilarang komponen bersarang, logical properties, setiap warna punya pasangan `dark:`, dan lint serta `tsc` harus bersih.

## Approaches

1. **Kontrol di dalam komponen peta (`spatial-map-inner.tsx`), dirender sebagai komponen React saudara.** ✅ Dipilih. Kedua halaman langsung mendapat fitur ini tanpa menyentuh file halaman. Mekanisme `setStyle` + `transformStyle` yang sudah ada untuk pergantian tema bisa dipakai ulang.
2. Pemilih ditaruh di filter bar halaman. ❌ Mengubah halaman, padahal pengguna tidak mau itu.
3. `IControl` bawaan MapLibre. ❌ DOM harus disusun imperatif di luar React, sehingga melanggar aturan ikon dan styling proyek.

## Keputusan pembangun (bukan dari pengguna)

- Konfigurasi basemap dan fungsi murni (`resolveBasemapStyle`, `getPolygonFillOpacity`) dipisah ke `basemaps.ts` supaya bisa dites dengan `node:test`.
- Saat tema berganti, gaya peta tetap dimuat ulang meskipun basemap Jalan/Satelit tidak berubah. Ini menyederhanakan alur: satu effect untuk `[isDark, basemap]`.
- Pemilih basemap memakai `ToggleGroup`, tombol mata memakai `Toggle`. Keduanya dari `@/components/ui`.
- Dikerjakan di branch yang sudah ada, `feat/public-map` (atas arahan pengguna: tidak membuat branch baru), setelah di-fast-forward ke `dev`.
