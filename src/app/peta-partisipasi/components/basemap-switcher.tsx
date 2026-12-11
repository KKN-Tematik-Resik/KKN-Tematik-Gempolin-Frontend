"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BASEMAP_OPTIONS, type BasemapId } from "./basemaps";

export interface BasemapSwitcherProps {
  value: BasemapId;
  onChange: (id: BasemapId) => void;
}

export default function BasemapSwitcher({
  value,
  onChange,
}: BasemapSwitcherProps) {
  const active = BASEMAP_OPTIONS.find((o) => o.id === value);

  return (
    <div className="flex flex-col items-start gap-1">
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
          <ToggleGroupItem key={o.id} value={o.id}>
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {active ? (
        <p className="rounded bg-white/80 px-1.5 text-[10px] text-gray-600 dark:bg-gray-900/80 dark:text-gray-300">
          {active.attribution}
        </p>
      ) : null}
    </div>
  );
}
