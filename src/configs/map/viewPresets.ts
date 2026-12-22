import { TDisplaySettings } from 'src/types/global';

// Layers a view preset owns. Applying a preset switches all of these off first, then turns on the
// preset's own. Everything else (view mode, rivers, labels, cell data) is left as the user set it.
export const PRESET_MANAGED_LAYERS = [
  'landform',
  'landformRelief',
  'biome',
  'biomeRelief',
  'population',
  'temperature',
  'precipitation',
  'rainShadow',
  'economy',
  'nationBorders',
  'nationFill',
  'provinceBorders',
  'ethnicBorders',
  'ethnicFill',
  'ethnicLabels',
  'religion',
  'belief',
  'technology',
] as const satisfies readonly (keyof TDisplaySettings)[];

export type TViewPresetId =
  | 'landform'
  | 'biome'
  | 'political'
  | 'ethnic'
  | 'climate'
  | 'population'
  | 'religion'
  | 'belief'
  | 'technology';

export type TViewPreset = {
  id: TViewPresetId;
  label: string;
  /** one plain-language line for the tooltip and the legend */
  description: string;
  layers: readonly (typeof PRESET_MANAGED_LAYERS)[number][];
};

export const VIEW_PRESETS: readonly TViewPreset[] = [
  {
    id: 'landform',
    label: 'Landform',
    description: 'Mountains, hills, plains and valleys',
    layers: ['landform', 'landformRelief'],
  },
  {
    id: 'biome',
    label: 'Biome',
    description: 'Forests, deserts and other climate zones',
    layers: ['biomeRelief'],
  },
  {
    id: 'political',
    label: 'Political',
    description: 'Nations and their borders',
    layers: ['biomeRelief', 'nationBorders', 'nationFill', 'provinceBorders'],
  },
  {
    id: 'ethnic',
    label: 'Ethnic',
    description: 'Where each people lives',
    layers: ['biomeRelief', 'ethnicBorders', 'ethnicFill', 'ethnicLabels'],
  },
  {
    id: 'climate',
    label: 'Climate',
    description: 'Temperature from cold to hot',
    layers: ['temperature'],
  },
  {
    id: 'population',
    label: 'Population',
    description: 'How many people live where',
    layers: ['population'],
  },
  {
    id: 'religion',
    label: 'Religion',
    description: 'Organised faiths and how far they spread',
    layers: ['biomeRelief', 'religion'],
  },
  {
    id: 'belief',
    label: 'Folk belief',
    description: 'The old beliefs of each people',
    layers: ['biomeRelief', 'belief'],
  },
  {
    id: 'technology',
    label: 'Technology',
    description: 'How far each nation has come',
    layers: ['biomeRelief', 'technology'],
  },
];

export type TViewMode = '2d' | 'iso' | '3d';

export const VIEW_MODES: readonly { id: TViewMode; label: string }[] = [
  { id: '2d', label: '2D' },
  { id: 'iso', label: 'Iso' },
  { id: '3d', label: '3D' },
];
