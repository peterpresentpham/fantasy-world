/** Heights of the 3D world, in map units. The sea surface lies at zero. */
export const TERRAIN_HEIGHTS = {
  /** land next to the sea stands this far above it */
  shore: 0.9,
  land: 26,
  seaFloor: 13,
  /** bottom of the block */
  base: -18,
} as const;

export const SUNSET = {
  zenith: '#27375f',
  middle: '#a4617a',
  horizon: '#f0a468',
  sun: '#ffd9a0',
  water: '#1f6f8a',
  deepWater: '#0d3345',
  cloud: '#ffdcc2',
  /** towards the sun: low, so mountains throw long shadows */
  sunDirection: [-0.62, 0.3, -0.5],
} as const;

export type TSceneQuality = {
  mirrorSize: number | null;
  shadowSize: number;
  maxPixelRatio: number;
  cloudLayers: number;
  /** shortest time between two frames while only the water and the clouds move */
  frameMs: number;
};

export const SCENE_QUALITY: Record<'high' | 'low', TSceneQuality> = {
  high: { mirrorSize: 512, shadowSize: 4096, maxPixelRatio: 2, cloudLayers: 2, frameMs: 0 },
  low: { mirrorSize: null, shadowSize: 1024, maxPixelRatio: 1.5, cloudLayers: 1, frameMs: 33 },
};

/** OrbitControls speed: 2 is one turn in 30 seconds. */
export const ORBIT_SPEED = 0.35;
