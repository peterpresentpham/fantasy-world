import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { describe, expect, it } from 'vitest';
import { hasSavedWorld, useMapExplorerStore } from './mapExplorerStore';

describe('applyWorld', () => {
  it('puts every setting the world leaves out back to its default', () => {
    const store = useMapExplorerStore.getState();
    store.setSeaLevel(0.7);
    store.setNationCount(25);
    store.setCellCount(5000);
    store.setTopography('archipelago');
    store.setClimateControl({ ...DEFAULT_CONFIG.climateControl, temperatureOffset: 0.3 });

    store.applyWorld({ seed: 'shared' });

    expect(useMapExplorerStore.getState()).toMatchObject({
      seed: 'shared',
      topography: DEFAULT_CONFIG.topography,
      seaLevel: DEFAULT_CONFIG.seaLevel,
      nationCount: DEFAULT_CONFIG.nationCount,
      cellCount: DEFAULT_CONFIG.cellCount,
      climateControl: DEFAULT_CONFIG.climateControl,
    });
  });

  it('keeps the settings the world does give', () => {
    useMapExplorerStore.getState().applyWorld({ seed: 'b', seaLevel: 0.4, nationCount: 5 });
    expect(useMapExplorerStore.getState()).toMatchObject({ seaLevel: 0.4, nationCount: 5 });
  });
});

describe('hasSavedWorld', () => {
  const storage = (raw: string | null) => ({ getItem: () => raw });

  it('is false in a browser that has never kept a world', () => {
    expect(hasSavedWorld(storage(null))).toBe(false);
    expect(hasSavedWorld(storage('{"state":{},"version":9}'))).toBe(false);
  });

  it('is true once a world is saved, whether or not the intro was ever closed', () => {
    expect(hasSavedWorld(storage('{"state":{"seed":"world123456"},"version":9}'))).toBe(true);
  });

  it('keeps the world when the storage cannot be read', () => {
    expect(hasSavedWorld(storage('not json'))).toBe(true);
    expect(
      hasSavedWorld({
        getItem: () => {
          throw new Error('blocked');
        },
      })
    ).toBe(true);
  });
});
