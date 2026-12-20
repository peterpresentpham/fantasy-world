export type TMapStyleId = 'modern' | 'antique';

type TRgb = { r: number; g: number; b: number };

export type TMapStyle = {
  id: TMapStyleId;
  shallowWater: TRgb;
  deepWater: TRgb;
  /** terrain colours are mixed with this paper tone by `paperMix` (0 = untouched) */
  paper: TRgb;
  paperMix: number;
  /** same, for data layers such as climate, which must stay easy to read */
  dataPaperMix: number;
  /** strength of the nation and ethnic colours */
  tint: number;
  coast: { color: string; width: number; alpha: number };
  border: { color: string; width: number; provinceWidth: number };
  river: { thin: TRgb; wide: TRgb; glow: boolean };
  label: { fill: string; halo: string; haloWidth: number };
};

export const MAP_STYLES: Record<TMapStyleId, TMapStyle> = {
  modern: {
    id: 'modern',
    shallowWater: { r: 38, g: 82, b: 128 },
    deepWater: { r: 5, g: 14, b: 30 },
    paper: { r: 255, g: 255, b: 255 },
    paperMix: 0,
    dataPaperMix: 0,
    tint: 1,
    coast: { color: '#0b1a2b', width: 1, alpha: 0.75 },
    border: { color: '#1f2937', width: 1.2, provinceWidth: 0.6 },
    river: { thin: { r: 100, g: 200, b: 232 }, wide: { r: 21, g: 101, b: 192 }, glow: true },
    label: {
      fill: 'rgba(241, 245, 249, 0.95)',
      halo: 'rgba(2, 6, 23, 0.82)',
      haloWidth: 3.2,
    },
  },
  antique: {
    id: 'antique',
    shallowWater: { r: 214, g: 205, b: 172 },
    deepWater: { r: 190, g: 184, b: 156 },
    paper: { r: 238, g: 222, b: 184 },
    paperMix: 0.58,
    dataPaperMix: 0.25,
    tint: 0.62,
    coast: { color: '#3f2a17', width: 1.5, alpha: 0.95 },
    border: { color: '#5a3420', width: 1.3, provinceWidth: 0.55 },
    river: { thin: { r: 104, g: 124, b: 132 }, wide: { r: 62, g: 86, b: 100 }, glow: false },
    label: {
      fill: '#33200f',
      halo: 'rgba(240, 226, 192, 0.6)',
      haloWidth: 3,
    },
  },
};
