'use client';

import { BIOME_CONFIG, LANDFORM_CONFIG } from 'src/configs/map/landform-biome';
import useI18n from 'src/hooks/useI18n';

function renderLegendItem(key: string, label: string, item: { icon: string; color: string }) {
  return (
    <div
      key={key}
      className="fantasy-glass flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs"
    >
      <div className="flex items-center gap-2">
        <span className="text-sm">{item.icon}</span>
        <span className="font-medium">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="fantasy-text-muted text-[10px]">{item.color}</span>
        <span
          className="fantasy-border-gold inline-block size-3 rounded-full"
          style={{ backgroundColor: item.color }}
        />
      </div>
    </div>
  );
}

export default function PalettePanel() {
  const { t } = useI18n();
  const landformEntries = Object.entries(LANDFORM_CONFIG);
  const biomeEntries = Object.entries(BIOME_CONFIG);

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h3 className="fantasy-text-muted text-xs font-semibold tracking-wide uppercase">
          {t.panels.landform}
        </h3>
        <div className="space-y-2">
          {landformEntries.map(([key, item]) =>
            renderLegendItem(
              `landform-${key}`,
              t.landform[key as keyof typeof LANDFORM_CONFIG],
              item
            )
          )}
        </div>
      </section>
      <section className="space-y-2">
        <h3 className="fantasy-text-muted text-xs font-semibold tracking-wide uppercase">
          {t.panels.biome}
        </h3>
        <div className="space-y-2">
          {biomeEntries.map(([key, item]) =>
            renderLegendItem(`biome-${key}`, t.biome[key as keyof typeof BIOME_CONFIG], item)
          )}
        </div>
      </section>
    </div>
  );
}
