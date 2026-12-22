import {
  PRESET_MANAGED_LAYERS,
  TViewMode,
  TViewPreset,
  VIEW_PRESETS,
} from 'src/configs/map/viewPresets';
import { TDisplaySettings } from 'src/types/global';

export function applyViewPreset(current: TDisplaySettings, preset: TViewPreset): TDisplaySettings {
  const next = { ...current };
  for (const layer of PRESET_MANAGED_LAYERS) next[layer] = false;
  for (const layer of preset.layers) next[layer] = true;
  return next;
}

/** The preset whose layers are exactly the enabled managed layers, or null for a custom mix. */
export function detectViewPreset(settings: TDisplaySettings): TViewPreset | null {
  const enabled = PRESET_MANAGED_LAYERS.filter((layer) => settings[layer]);
  return (
    VIEW_PRESETS.find(
      (preset) =>
        preset.layers.length === enabled.length && preset.layers.every((layer) => settings[layer])
    ) ?? null
  );
}

/** Nations over terrain, without provinces or data: for the timeline and the daily challenge. */
export function getPlainNationDisplay(current: TDisplaySettings): TDisplaySettings {
  const political = VIEW_PRESETS.find(({ id }) => id === 'political');
  const settings = political ? applyViewPreset(current, political) : current;
  return { ...settings, provinceBorders: false, labels: true, rivers: true };
}

const PAST_VIEWS = ['population', 'religion', 'belief', 'technology'] as const;

/**
 * The map of a past year: the nations of that time, or, when the population or a culture view is
 * shown, the people, faiths, beliefs or eras of that time.
 */
export function getPastDisplay(current: TDisplaySettings): TDisplaySettings {
  const kept = PAST_VIEWS.find((id) => current[id]);
  const preset = kept && VIEW_PRESETS.find(({ id }) => id === kept);
  if (!preset) return getPlainNationDisplay(current);
  return {
    ...applyViewPreset(current, preset),
    provinceBorders: false,
    labels: true,
    rivers: true,
  };
}

export function getViewMode(settings: TDisplaySettings): TViewMode {
  if (settings.threeDim) return '3d';
  if (settings.isometric) return 'iso';
  return '2d';
}

export function applyViewMode(current: TDisplaySettings, mode: TViewMode): TDisplaySettings {
  return { ...current, isometric: mode === 'iso', threeDim: mode === '3d' };
}
