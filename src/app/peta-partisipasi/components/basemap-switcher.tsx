"use client";

import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { BASEMAP_OPTIONS, type BasemapId } from "./basemaps";

export interface BasemapSwitcherProps {
  value: BasemapId;
  onChange: (id: BasemapId) => void;
  polygonsVisible: boolean;
  onTogglePolygons: (visible: boolean) => void;
}

export default function BasemapSwitcher({
  value,
  onChange,
  polygonsVisible,
  onTogglePolygons,
}: BasemapSwitcherProps) {
  const active = BASEMAP_OPTIONS.find((o) => o.id === value);

  return (
    // w-min di layar sempit: atribusi dibungkus selebar baris tombol agar tidak menabrak tombol zoom
    <div className="flex w-min flex-col items-start gap-1 sm:w-auto">
      <div className="flex items-center gap-2">
        <ToggleGroup
          variant="outline"
          size="xs"
          spacing={0}
          aria-label="Pilih peta dasar"
          value={[value]}
          onValueChange={(groupValue) => {
            // Klik tombol yang sudah aktif mengirim [] — abaikan agar selalu ada satu pilihan
            const next = BASEMAP_OPTIONS.find((o) => o.id === groupValue[0]);
            if (next) onChange(next.id);
          }}
          className="rounded-lg bg-white/95 shadow-theme-xs dark:bg-gray-900/95"
        >
          {BASEMAP_OPTIONS.map((o) => (
            <ToggleGroupItem className="min-h-10 min-w-10 px-2" key={o.id} value={o.id}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Toggle
          variant="outline"
          size="icon"
          pressed={polygonsVisible}
          onPressedChange={onTogglePolygons}
          // Label tetap; status tampil/sembunyi dibawa aria-pressed agar pembaca layar tidak kontradiktif
          aria-label="Tampilkan poligon RT"
          className="bg-white/95 shadow-theme-xs dark:bg-gray-900/95"
        >
          {polygonsVisible ? <EyeIcon /> : <EyeCloseIcon />}
        </Toggle>
      </div>
      {active ? (
        <p className="rounded bg-white/80 px-1.5 text-xs text-gray-600 dark:bg-gray-900/80 dark:text-gray-300">
          {active.attribution}
        </p>
      ) : null}
    </div>
  );
}
