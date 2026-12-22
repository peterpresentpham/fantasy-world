import { TNumRecordBiome, TNumRecordLandform } from 'src/types/global';

/**
 * Kilometres in one unit of the map. The default 1200 × 760 map is then 3,000 × 1,900 km, about
 * the size of Europe, and a cell of a 15,000-cell world covers some 380 km².
 */
export const KM_PER_UNIT = 2.5;

/**
 * People per km² a land of each kind feeds before industry, with farming of its time (rough
 * figures: France around 1300 ≈ 40, steppe herders 1–3, taiga and deserts below 1).
 */
export const RURAL_DENSITY: TNumRecordBiome = {
  unknown: 0,
  plain: 45,
  grassland: 30,
  temperate_forest: 18,
  savanna: 12,
  wetland: 10,
  tropical_forest: 8,
  montane_shrub: 4,
  steppe: 3,
  boreal_forest: 1.5,
  desert_cold: 0.6,
  desert_hot: 0.4,
  tundra: 0.1,
  ice: 0,
  freshwater: 0,
  marine: 0,
};

/** How the shape of the land changes what it feeds; each factor is applied once. */
export const LANDFORM_DENSITY: TNumRecordLandform = {
  marine_deep: 0,
  marine_shallow: 0,
  lake: 0,
  coast: 1.3,
  plain: 1.15,
  valley: 1.4,
  hills: 0.8,
  plateau: 0.7,
  mountain: 0.35,
  volcanic_field: 1.5,
};

export const DEMOGRAPHY = {
  /** a river through the cell: floodplain farming and trade */
  river: 2.5,
  /** a river or lake next to the cell */
  nearWater: 1.5,
  /** a desert with a river is an oasis, never thinner than this (people per km²) */
  oasisDensity: 30,
  /** climate: temperature and rain closest to these feed the most */
  climate: { tempIdeal: 0.58, tempTolerance: 0.3, precipIdeal: 0.52, precipTolerance: 0.32 },
  /** climate multiplies the density by min + range × fitness */
  climateFactor: { min: 0.55, range: 0.65 },
  noise: { min: 0.85, range: 0.3 },
  urban: {
    /** km over land a city draws its food and people from (a few days on foot) */
    reachKm: 80,
    /** share of the people around a city who live in it */
    share: 0.1,
    capital: 1.6,
    hub: 1.3,
    /** a harbour or a river at the gate */
    site: 1.2,
    /** the largest pre-industrial cities held a few hundred thousand people */
    max: 450_000,
  },
} as const;
