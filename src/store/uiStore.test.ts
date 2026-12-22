import { afterEach, describe, expect, it, vi } from 'vitest';

/** Loads a fresh store, as a page load with this saved state would. */
async function loadWith(saved: object | null) {
  const items = new Map<string, string>();
  if (saved) items.set('ui-state', JSON.stringify({ state: saved, version: 3 }));
  vi.resetModules();
  // zustand reads `window.localStorage`, which the node test environment does not have
  const localStorage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
  vi.stubGlobal('window', { localStorage });
  const { useUiStore } = await import('./uiStore');
  return useUiStore.getState();
}

describe('map style of a visitor', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is hand-drawn on the first visit', async () => {
    expect((await loadWith(null)).mapStyle).toBe('antique');
  });

  it('stays as it was for people who came before the choice existed', async () => {
    expect((await loadWith({ introSeen: true })).mapStyle).toBe('modern');
  });

  it('is remembered', async () => {
    expect((await loadWith({ mapStyle: 'antique' })).mapStyle).toBe('antique');
    expect((await loadWith({ mapStyle: 'modern' })).mapStyle).toBe('modern');
  });
});

describe('language of a visitor', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function loadIn(languages: string[], saved: object | null) {
    vi.stubGlobal('navigator', { languages });
    return loadWith(saved);
  }

  it('follows the browser until the visitor picks one', async () => {
    expect((await loadIn(['vi-VN'], null)).locale).toBe('vi');
    expect((await loadIn(['en-GB'], null)).locale).toBe('en');
    expect((await loadIn(['vi-VN'], { introSeen: true })).locale).toBe('vi');
  });

  it('keeps the language the visitor picked, whatever the browser says', async () => {
    expect((await loadIn(['vi-VN'], { chosenLocale: 'en' })).locale).toBe('en');
    expect((await loadIn(['en-US'], { chosenLocale: 'vi' })).locale).toBe('vi');
    expect((await loadIn(['vi-VN'], { chosenLocale: 'fr' })).locale).toBe('vi');
  });
});
