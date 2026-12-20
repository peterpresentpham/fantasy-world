import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { describe, expect, it } from 'vitest';
import { buildWorldSearch, parseWorldParams } from './worldUrl';

const defaults = {
  seed: 'abc',
  topography: DEFAULT_CONFIG.topography,
  seaLevel: DEFAULT_CONFIG.seaLevel,
  nationCount: DEFAULT_CONFIG.nationCount,
  cellCount: DEFAULT_CONFIG.cellCount,
  climateControl: DEFAULT_CONFIG.climateControl,
};

describe('worldUrl', () => {
  it('only puts the seed in the link when everything else is default', () => {
    expect(buildWorldSearch(defaults)).toBe('?seed=abc');
  });

  it('round-trips a custom world', () => {
    const world = {
      seed: 'my world',
      topography: 'archipelago' as const,
      seaLevel: 0.55,
      nationCount: 7,
      cellCount: 8000,
      climateControl: {
        temperatureOffset: -0.2,
        temperatureContrast: 1.4,
        precipitationScale: 0.9,
        precipitationOffset: 0.05,
        humanImpact: 0,
      },
    };
    expect(parseWorldParams(buildWorldSearch(world))).toEqual(world);
  });

  it('ignores unknown or out-of-range values', () => {
    expect(parseWorldParams('?seed=&topo=nope&sea=3&nations=1&cells=10&nations=2.5')).toEqual({});
    expect(parseWorldParams(`?seed=${'x'.repeat(65)}`)).toEqual({});
    expect(parseWorldParams('?sea=abc&cells=')).toEqual({});
  });

  it('drops a climate that is incomplete or out of range', () => {
    for (const climate of ['0.1,1,1', '0.1,1,1,0,9', '0.1,1,x,0,0.5', '0,1,1,0,0.5,1', ',,,,']) {
      expect(parseWorldParams(`?seed=a&climate=${climate}`)).toEqual({ seed: 'a' });
    }
  });

  it('trims the seed and keeps valid settings next to invalid ones', () => {
    expect(parseWorldParams('?seed=%20hello%20&topo=ranges&cells=99999')).toEqual({
      seed: 'hello',
      topography: 'ranges',
    });
  });
});
