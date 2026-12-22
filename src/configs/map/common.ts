import { TClimateControl, TDisplaySettings, TTopography } from 'src/types/global';

// Muted on purpose: the colours lie over terrain and are also used as text in the panels, so each
// one keeps a contrast of at least 2.8 on the dark and the parchment theme. The order matters:
// every colour is as far as possible from the ones before it, so few nations never look alike.
export const NATION_COLORS = [
  '#a54869',
  '#279d6b',
  '#8c81d8',
  '#1167a8',
  '#c97839',
  '#6d650f',
  '#c96c97',
  '#4e85a1',
  '#855fb1',
  '#ab5d17',
  '#197e61',
  '#93890e',
  '#967278',
  '#666986',
  '#5e8224',
  '#7a8d72',
  '#4d71bf',
  '#816553',
  '#bd5a63',
  '#ab5d9a',
  '#4f87d1',
  '#286d7e',
  '#b77e7a',
  '#657c64',
  '#907baa',
  '#94794a',
  '#546a53',
  '#b174bf',
  '#3f731f',
  '#1f9996',
  '#8b5689',
  '#a94b3a',
  '#568d56',
  '#8f611e',
  '#7276b8',
  '#ac7ea0',
  '#388185',
  '#6962a2',
  '#d26d68',
  '#af684e',
];

type TConfig = {
  width: number;
  height: number;
  seed: string;
  cellCount: number;
  minCells: number;
  maxCells: number;
  seaLevel: number;
  topography: TTopography;
  nationCount: number;
  climateControl: TClimateControl;
  displaySettings: TDisplaySettings;
};

export const DEFAULT_CONFIG: TConfig = {
  width: 1200,
  height: 760,
  seed: 'world-001',
  cellCount: 15000,
  minCells: 4000,
  maxCells: 15000,
  seaLevel: 0.5,
  topography: 'balanced',
  nationCount: 10,
  climateControl: {
    temperatureOffset: 0,
    temperatureContrast: 1,
    precipitationScale: 1.3,
    precipitationOffset: 0.12,
    humanImpact: 0.5,
  },
  displaySettings: {
    landform: false,
    landformRelief: false,
    biome: false,
    biomeRelief: true,
    isometric: false,
    threeDim: false,
    population: false,
    temperature: false,
    precipitation: false,
    rainShadow: false,
    economy: false,
    rivers: true,
    nationBorders: true,
    nationFill: true,
    provinceBorders: true,
    ethnicBorders: false,
    ethnicFill: false,
    ethnicLabels: false,
    religion: false,
    belief: false,
    technology: false,
    labels: true,
    cellData: false,
  },
};

/** Lloyd relaxation of the cell sites: number of passes and how far each pass moves a site (0..1). */
export const MESH_RELAXATION = { passes: 1, strength: 0.7 } as const;
