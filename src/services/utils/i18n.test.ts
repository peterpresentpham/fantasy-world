import { EN_MESSAGES } from 'src/configs/i18n/en';
import { VI_MESSAGES } from 'src/configs/i18n/vi';
import { describe, expect, it } from 'vitest';
import { detectLocale, fill, formatNumber } from './i18n';

/** Paths of every text in a message tree, with the `{slots}` it uses. */
function collect(tree: object, prefix = ''): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [key, value] of Object.entries(tree)) {
    const path = `${prefix}${key}`;
    if (typeof value === 'string')
      out.set(path, [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort());
    else if (typeof value === 'function') out.set(path, []);
    else for (const [inner, slots] of collect(value as object, `${path}.`)) out.set(inner, slots);
  }
  return out;
}

describe('languages', () => {
  it('follows the first language of the browser', () => {
    expect(detectLocale(['vi-VN', 'en-US'])).toBe('vi');
    expect(detectLocale(['vi'])).toBe('vi');
    expect(detectLocale(['en-US', 'vi-VN'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });

  it('fills the slots of a message and leaves unknown ones', () => {
    expect(fill('Year {year} · {title}', { year: 300, title: 'Founded' })).toBe(
      'Year 300 · Founded'
    );
    expect(fill('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });

  it('writes numbers the way each language does', () => {
    expect(formatNumber(1234567, 'en')).toBe('1,234,567');
    expect(formatNumber(1234567, 'vi')).toBe('1.234.567');
  });

  it('has every English text in Vietnamese too, with the same slots', () => {
    const english = collect(EN_MESSAGES);
    const vietnamese = collect(VI_MESSAGES);
    expect([...vietnamese.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [path, slots] of english)
      expect([path, vietnamese.get(path)]).toEqual([path, slots]);
  });

  it('never leaves a Vietnamese text empty', () => {
    for (const [path] of collect(VI_MESSAGES)) {
      const value = path
        .split('.')
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], VI_MESSAGES);
      if (typeof value === 'string') expect([path, value.trim().length > 0]).toEqual([path, true]);
    }
  });
});
