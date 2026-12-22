"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, MapLayerMouseEvent, LayerSpecification, StyleSpecification } from "maplibre-gl";
import { formatPercentage, getParticipationColor } from "@/utils/calculations";
import type { SpatialSummaryItem } from "@/types/spatial";
import type { RtFeatureCollection } from "@/lib/spatial-service";
import { useTheme } from "@/context/theme-context";
import BasemapSwitcher from "./basemap-switcher";
import {
  getPolygonFillOpacity,
  resolveBasemapStyle,
  type BasemapId,
} from "./basemaps";

export interface SelectedRtInfo {
  rt: string;
  rw: string;
  percentage: number | null;
  numerator: number;
  denominator: number;
  statusLabel: string;
  lngLat: [number, number];
}

interface HoverTooltipState {
  rt: string;
  rw: string;
  x: number;
  y: number;
  containerWidth: number;
  containerHeight: number;
}

interface SpatialMapInnerProps {
  geojson: RtFeatureCollection;
  items: SpatialSummaryItem[];
  records: Pick<SpatialSummaryItem, "rt" | "rw">[];
  focusArea?: { rt: string; rw: string };
  onSelectRt?: (info: SelectedRtInfo) => void;
}

const GEMPOLSARI_CENTER: [number, number] = [107.55331, -6.93225];
const GEMPOLSARI_ZOOM = 14.5;
const SOURCE_ID = "rt-boundaries";
const FILL_LAYER_ID = "rt-fill";
const LINE_LAYER_ID = "rt-line";
const HOVER_LAYER_ID = "rt-fill-hover";
const HOVER_LINE_LAYER_ID = "rt-line-hover";

/** Warna layer RT yang bergantung tema (selain fill-color kelas partisipasi) */
function getThemeColors(isDark: boolean) {
  return {
    line: isDark ? "#0B0F19" : "#FFFFFF",
    hoverFill: isDark ? "#FFFFFF" : "#000000",
    hoverLine: isDark ? "#38BDF8" : "#0F172A",
  };
}

function getCustomLayers(
  isDark: boolean,
  fillColor: unknown[],
  fillOpacity: number,
  visible: boolean,
): LayerSpecification[] {
  const layout = { visibility: visible ? "visible" : "none" } as const;
  const colors = getThemeColors(isDark);
  return [
    {
      id: FILL_LAYER_ID,
      type: "fill",
      source: SOURCE_ID,
      layout,
      paint: {
        "fill-color": fillColor as never,
        "fill-opacity": fillOpacity,
      },
    },
    {
      id: LINE_LAYER_ID,
      type: "line",
      source: SOURCE_ID,
      layout,
      paint: {
        "line-color": colors.line,
        "line-width": 1.5,
      },
    },
    {
      id: HOVER_LAYER_ID,
      type: "fill",
      source: SOURCE_ID,
      layout,
      paint: {
        "fill-color": colors.hoverFill,
        "fill-opacity": [
          "case",
          ["boolean", ["feature-state", "hover"], false],
          0.12,
          0,
        ] as never,
      },
    },
    {
      id: HOVER_LINE_LAYER_ID,
      type: "line",
      source: SOURCE_ID,
      layout,
      paint: {
        "line-color": colors.hoverLine,
        "line-width": [
          "case",
          ["boolean", ["feature-state", "hover"], false],
          3,
          0,
        ] as never,
      },
    },
  ];
}

/** Menambahkan source GeoJSON + 4 layer peta (isi, garis, hover-fill, hover-garis) ke map */
function addMapLayers(
  map: MapLibreMap,
  geojson: RtFeatureCollection,
  isDark: boolean,
  fillColor: unknown[],
  fillOpacity: number,
  visible: boolean,
) {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: geojson,
      promoteId: "OBJECTID",
    });
  }
  const layers = getCustomLayers(isDark, fillColor, fillOpacity, visible);
  for (const layer of layers) {
    if (!map.getLayer(layer.id)) {
      map.addLayer(layer);
    }
  }
}

function buildFillColorExpression(
  items: SpatialSummaryItem[],
  records: SpatialMapInnerProps["records"],
  isDark: boolean,
): unknown[] {
  // Hanya RT yang memiliki record dan tersaring yang dibuat transparan.
  const neutral = getParticipationColor(null, isDark);
  if (!records.length) return ["to-color", neutral];
  const visible = new Map(items.map((item) => [item.rw + item.rt, item]));
  const colors: unknown[] = ["match", ["concat", ["get", "RW"], ["get", "RT"]]];
  const labels = new Set(records.map(({ rw, rt }) => rw + rt));
  for (const label of labels) {
    const item = visible.get(label);
    colors.push(label, item ? getParticipationColor(item.participationClass, isDark) : "transparent");
  }
  return [...colors, neutral];
}

function fitArea(
  map: MapLibreMap,
  geojson: RtFeatureCollection,
  area?: SpatialMapInnerProps["focusArea"],
) {
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const { geometry, properties } of geojson.features) {
    if (area && (properties.RT !== area.rt || properties.RW !== area.rw)) continue;
    const rings = geometry.type === "Polygon" ? geometry.coordinates : geometry.coordinates.flat();
    for (const ring of rings) {
      for (const [lng, lat] of ring) {
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        west = Math.min(west, lng);
        east = Math.max(east, lng);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
    }
  }
  if (!Number.isFinite(west)) return;
  const legend = window.matchMedia("(min-width: 64rem)").matches;
  map.fitBounds([[west, south], [east, north]], {
    padding: { top: 120, bottom: 72, left: 24, right: legend ? 320 : 24 },
    duration: 0,
    maxZoom: 17,
  });
}

export default function SpatialMapInner({
  geojson,
  items,
  records,
  focusArea,
  onSelectRt,
}: SpatialMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  // Geometri dari server tetap sama selama halaman hidup; ref cukup untuk efek mount & ganti basemap.
  const geojsonRef = useRef(geojson);
  geojsonRef.current = geojson;

  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltipState | null>(
    null,
  );
  const hoverItem = hoverTooltip && items.find(
    (item) => item.rt === hoverTooltip.rt && item.rw === hoverTooltip.rw,
  );
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const recordsRef = useRef(records);
  recordsRef.current = records;
  const [basemap, setBasemap] = useState<BasemapId>("standar");
  const basemapRef = useRef(basemap);
  basemapRef.current = basemap;
  const [polygonsVisible, setPolygonsVisible] = useState(true);
  const polygonsVisibleRef = useRef(polygonsVisible);
  polygonsVisibleRef.current = polygonsVisible;
  // Di ref agar tombol sembunyikan poligon bisa mereset sorotan hover
  const hoveredIdRef = useRef<string | number | null>(null);
  // Style basemap yang sedang terpasang, untuk melewati reload saat tema berganti tapi basemap sama
  const appliedStyleRef = useRef<string | StyleSpecification | null>(null);

  // Inisialisasi peta saat mount
  useEffect(() => {
    if (!containerRef.current) return;

    // Import maplibre-gl secara dinamis di dalam useEffect agar aman SSR
    let maplibre: typeof import("maplibre-gl");
    let map: MapLibreMap;
    let cancelled = false;

    const init = async () => {
      maplibre = await import("maplibre-gl");
      await import("maplibre-gl/dist/maplibre-gl.css");
      // Efek sudah dibersihkan selama impor (mis. StrictMode): tanpa ini tercipta peta yang tak pernah di-remove
      if (cancelled) return;

      // Mengatasi error Web Worker MapLibre v6 pada bundler Next.js (Webpack/Turbopack)
      if (typeof window !== "undefined") {
        maplibre.setWorkerUrl(
          `${window.location.origin}/maplibre/maplibre-gl-worker.mjs`,
        );
      }

      const initialIsDark = isDarkRef.current;
      appliedStyleRef.current = resolveBasemapStyle(
        basemapRef.current,
        initialIsDark,
      );
      map = new maplibre.Map({
        container: containerRef.current!,
        style: appliedStyleRef.current,
        center: GEMPOLSARI_CENTER,
        zoom: GEMPOLSARI_ZOOM,
        attributionControl: false,
      });

      fitArea(map, geojsonRef.current, focusArea);
      map.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        const fillColor = buildFillColorExpression(itemsRef.current, recordsRef.current, isDarkRef.current);
        addMapLayers(
          map,
          geojsonRef.current,
          isDarkRef.current,
          fillColor,
          getPolygonFillOpacity(basemapRef.current),
          polygonsVisibleRef.current,
        );

        // Interaksi hover: ubah kursor dan aktifkan feature-state hover + tooltip kursor
        map.on("mousemove", FILL_LAYER_ID, (e: MapLayerMouseEvent) => {
          // Selama style baru (ganti basemap/tema) dimuat, setFeatureState melempar error
          if (!map.getSource(SOURCE_ID)) return;
          if (e.features && e.features.length > 0) {
            map.getCanvas().style.cursor = "pointer";
            const feature = e.features[0];
            const newHoveredId = feature.id ?? null;

            // Hanya perbarui feature-state jika kursor berpindah poligon
            if (hoveredIdRef.current !== newHoveredId) {
              if (hoveredIdRef.current !== null) {
                map.setFeatureState(
                  { source: SOURCE_ID, id: hoveredIdRef.current },
                  { hover: false },
                );
              }
              hoveredIdRef.current = newHoveredId;
              if (hoveredIdRef.current !== null) {
                map.setFeatureState(
                  { source: SOURCE_ID, id: hoveredIdRef.current },
                  { hover: true },
                );
              }
            }

            const props = feature.properties as {
              RT: string;
              RW: string;
            };

            const found = itemsRef.current.find(
              (item) => item.rt === props.RT && item.rw === props.RW,
            );

            if (found) {
              // Baca dimensi kontainer saat event terjadi agar akurat setelah resize
              const w = containerRef.current?.clientWidth ?? 800;
              const h = containerRef.current?.clientHeight ?? 600;
              setHoverTooltip({
                rt: found.rt,
                rw: found.rw,
                x: e.point.x,
                y: e.point.y,
                containerWidth: w,
                containerHeight: h,
              });
            } else {
              map.getCanvas().style.cursor = "";
              setHoverTooltip(null);
            }
          }
        });

        map.on("mouseleave", FILL_LAYER_ID, () => {
          if (!map.getSource(SOURCE_ID)) return;
          map.getCanvas().style.cursor = "";
          if (hoveredIdRef.current !== null) {
            map.setFeatureState(
              { source: SOURCE_ID, id: hoveredIdRef.current },
              { hover: false },
            );
            hoveredIdRef.current = null;
          }
          setHoverTooltip(null);
        });

        // Interaksi klik: smooth flyTo dan picu callback detail rapor RT/RW
        map.on("click", FILL_LAYER_ID, (e: MapLayerMouseEvent) => {
          if (!e.features || e.features.length === 0 || !onSelectRt) return;

          const props = e.features[0].properties as {
            RT: string;
            RW: string;
          };

          // Cari data partisipasi untuk poligon yang diklik
          const found = itemsRef.current.find(
            (item) => item.rt === props.RT && item.rw === props.RW,
          );

          if (!found) return;

          map.flyTo({
            center: [e.lngLat.lng, e.lngLat.lat],
            zoom: 15.5,
            duration: 700,
          });

          onSelectRt({
            rt: found.rt,
            rw: found.rw,
            percentage: found.percentage,
            numerator: found.numerator,
            denominator: found.denominator,
            statusLabel: found.statusLabel,
            lngLat: [e.lngLat.lng, e.lngLat.lat],
          });
        });
      });

      mapRef.current = map;
    };

    void init();

    return () => {
      cancelled = true;
      if (map) map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Perbarui warna poligon saat items atau records berubah
  useEffect(() => {
    const map = mapRef.current;
    // getLayer, bukan isStyleLoaded(): yang terakhir false selama tile masih dimuat sehingga klik filter terbuang
    if (!map || !map.getLayer(FILL_LAYER_ID)) return;

    const fillColor = buildFillColorExpression(items, records, isDark);
    map.setPaintProperty(FILL_LAYER_ID, "fill-color", fillColor as never);
  }, [items, records, isDark]);

  // Perbarui basemap saat tema atau pilihan basemap berubah
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Dihitung saat style selesai dimuat (bukan saat effect jalan) agar filter kelas yang diklik selama loading tidak hilang
    const getFillColor = () =>
      buildFillColorExpression(itemsRef.current, recordsRef.current, isDark);
    const fillOpacity = getPolygonFillOpacity(basemap);
    const targetStyle = resolveBasemapStyle(basemap, isDark);

    // Jalan tidak bergantung tema: cukup warnai ulang garis RT agar tile tidak dimuat ulang (kedip).
    // fill-color kelas partisipasi sudah diperbarui effect warna di atas.
    if (targetStyle === appliedStyleRef.current && map.getLayer(FILL_LAYER_ID)) {
      const colors = getThemeColors(isDark);
      map.setPaintProperty(LINE_LAYER_ID, "line-color", colors.line);
      map.setPaintProperty(HOVER_LAYER_ID, "fill-color", colors.hoverFill);
      map.setPaintProperty(HOVER_LINE_LAYER_ID, "line-color", colors.hoverLine);
      return;
    }
    appliedStyleRef.current = targetStyle;

    // Re-attach layers setelah style baru dimuat sebagai jaring pengaman fallback
    const onStyleLoad = () => {
      addMapLayers(
        map,
        geojsonRef.current,
        isDark,
        getFillColor(),
        fillOpacity,
        polygonsVisibleRef.current,
      );
    };

    map.once("style.load", onStyleLoad);

    // Gunakan diff: false agar style swap memicu reload penuh dan transformStyle menginjeksi layer secara atomik
    map.setStyle(targetStyle, {
      diff: false,
      transformStyle: (_prev: StyleSpecification | undefined, nextStyle: StyleSpecification) => ({
        ...nextStyle,
        sources: {
          ...nextStyle.sources,
          [SOURCE_ID]: {
            type: "geojson",
            data: geojsonRef.current,
            promoteId: "OBJECTID",
          },
        },
        layers: [
          ...nextStyle.layers,
          ...getCustomLayers(
            isDark,
            getFillColor(),
            fillOpacity,
            polygonsVisibleRef.current,
          ),
        ],
      }),
    });

    // Cleanup: batalkan listener jika tema/basemap berubah lagi sebelum style selesai dimuat
    return () => {
      map.off("style.load", onStyleLoad);
    };
  }, [isDark, basemap]);

  const handleTogglePolygons = (visible: boolean) => {
    setPolygonsVisible(visible);
    polygonsVisibleRef.current = visible;
    const map = mapRef.current;
    if (!map) return;
    for (const id of [
      FILL_LAYER_ID,
      LINE_LAYER_ID,
      HOVER_LAYER_ID,
      HOVER_LINE_LAYER_ID,
    ]) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
      }
    }
    if (!visible) {
      // Layer tersembunyi tidak memicu mouseleave, jadi bersihkan sorotan & tooltip manual
      // Saat style baru masih dimuat source belum ada dan removeFeatureState akan melempar error
      if (map.getSource(SOURCE_ID)) map.removeFeatureState({ source: SOURCE_ID });
      hoveredIdRef.current = null;
      map.getCanvas().style.cursor = "";
      setHoverTooltip(null);
    }
  };

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-xl sm:h-[620px] lg:h-[700px]">
      <div
        ref={containerRef}
        className="h-full w-full [&_.maplibregl-ctrl-group_button]:size-10!"
        aria-label="Peta Partisipasi Spasial Kelurahan Gempolsari"
        role="img"
      />

      <div className="absolute top-3 start-3 z-10">
        <BasemapSwitcher
          value={basemap}
          onChange={setBasemap}
          polygonsVisible={polygonsVisible}
          onTogglePolygons={handleTogglePolygons}
        />
      </div>

      <button
        type="button"
        className="absolute bottom-3 start-3 z-10 min-h-10 rounded-lg bg-white px-3 text-xs font-semibold text-gray-800 shadow-md dark:bg-gray-900 dark:text-gray-100"
        onClick={() => {
          if (mapRef.current) fitArea(mapRef.current, geojson);
        }}
      >
        Pusatkan peta
      </button>

      {/* Floating Micro-Tooltip saat kursor di atas poligon RT */}
      {hoverTooltip && hoverItem ? (
        <div
          className="pointer-events-none absolute z-30 w-48 rounded-lg border border-gray-200 bg-white/95 p-2.5 shadow-lg backdrop-blur-md transition-transform duration-75 dark:border-gray-700 dark:bg-gray-900/95"
          style={{
            left: `${
              hoverTooltip.x > hoverTooltip.containerWidth - 210
                ? hoverTooltip.x - 202
                : hoverTooltip.x + 14
            }px`,
            top: `${
              hoverTooltip.y > hoverTooltip.containerHeight - 95
                ? hoverTooltip.y - 90
                : hoverTooltip.y + 14
            }px`,
          }}
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-1.5 dark:border-gray-800">
            <span className="font-semibold text-gray-900 text-xs dark:text-white">
              {hoverTooltip.rt} / {hoverTooltip.rw}
            </span>
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: getParticipationColor(
                  hoverItem.participationClass,
                  isDark,
                ),
              }}
              aria-hidden="true"
            />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-[11px] text-gray-500 dark:text-gray-400">
              {hoverItem.statusLabel}
            </span>
            <span className="font-bold text-gray-900 text-xs tabular-nums dark:text-white">
              {hoverItem.percentage !== null ? formatPercentage(hoverItem.percentage) : null}
            </span>
          </div>
          {hoverItem.percentage !== null ? (
            <div className="text-xs text-gray-600 tabular-nums dark:text-gray-300">
              {hoverItem.numerator} dari {hoverItem.denominator}
            </div>
          ) : null}
          <div className="mt-1 border-t border-gray-100 pt-1 text-[10px] text-gray-500 italic dark:border-gray-800 dark:text-gray-400">
            (Klik untuk rapor lengkap)
          </div>
        </div>
      ) : null}
    </div>
  );
}
