import type { StyleSpecification } from "maplibre-gl";

// Hanya penyedia gratis tanpa API key (CARTO GL styles & Esri World Imagery)
export type BasemapId = "standar" | "jalan" | "satelit";

export interface BasemapOption {
  id: BasemapId;
  label: string;
  attribution: string;
}

const CARTO_ATTRIBUTION = "© CARTO · © OpenStreetMap contributors";
const ESRI_ATTRIBUTION = "© Esri · Maxar · Earthstar Geographics";

export const BASEMAP_OPTIONS: readonly BasemapOption[] = [
  { id: "standar", label: "Standar", attribution: CARTO_ATTRIBUTION },
  { id: "jalan", label: "Jalan", attribution: CARTO_ATTRIBUTION },
  { id: "satelit", label: "Satelit", attribution: ESRI_ATTRIBUTION },
];

const CARTO_POSITRON =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
const CARTO_DARK_MATTER =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const CARTO_VOYAGER =
  "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";

const esriSatelliteStyle = (brightnessMax: number): StyleSpecification => ({
  version: 8,
  sources: {
    "esri-imagery": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: ESRI_ATTRIBUTION,
    },
  },
  layers: [
    {
      id: "esri-imagery",
      type: "raster",
      source: "esri-imagery",
      paint: { "raster-brightness-max": brightnessMax },
    },
  ],
});

const ESRI_SATELLITE_LIGHT = esriSatelliteStyle(1);
// Citra diredupkan di mode gelap agar menyatu dengan UI gelap; poligon RT di layer sendiri sehingga warnanya tidak ikut redup
const ESRI_SATELLITE_DARK = esriSatelliteStyle(0.7);

/** Style MapLibre untuk basemap terpilih; "standar" mengikuti tema website */
export function resolveBasemapStyle(
  id: BasemapId,
  isDark: boolean,
): string | StyleSpecification {
  if (id === "jalan") return CARTO_VOYAGER;
  if (id === "satelit") return isDark ? ESRI_SATELLITE_DARK : ESRI_SATELLITE_LIGHT;
  return isDark ? CARTO_DARK_MATTER : CARTO_POSITRON;
}

/** Poligon lebih transparan di atas citra satelit agar atap & jalan tetap terlihat */
export function getPolygonFillOpacity(id: BasemapId): number {
  return id === "satelit" ? 0.5 : 0.78;
}
