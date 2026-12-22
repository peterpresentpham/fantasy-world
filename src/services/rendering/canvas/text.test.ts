import { EN_MESSAGES } from 'src/configs/i18n/en';
import { VI_MESSAGES } from 'src/configs/i18n/vi';
import { describe, expect, it } from 'vitest';
import { toMapRiverName } from './text';

describe('river names on the map', () => {
  it('drop the number and put the kind where each language puts it', () => {
    expect(toMapRiverName('Glen-3 stream', EN_MESSAGES)).toBe('Glen Stream');
    expect(toMapRiverName('Ael-12 river', EN_MESSAGES)).toBe('Ael River');
    expect(toMapRiverName('Glen-3 stream', VI_MESSAGES)).toBe('Suối Glen');
    expect(toMapRiverName('Ael-12 river', VI_MESSAGES)).toBe('Sông Ael');
  });

  it('leave a name of another shape as it is', () => {
    expect(toMapRiverName('Old Water Way', VI_MESSAGES)).toBe('Old Water Way');
  });
});
