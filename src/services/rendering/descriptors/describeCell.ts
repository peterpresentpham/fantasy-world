import { formatDecimal, formatNumber, fill } from 'src/services/utils/i18n';
import { clamp } from 'src/services/utils/math';
import { TCell, TCellDescription } from 'src/types/global';
import { TLocale, TMessages } from 'src/types/i18n';

export function describeCell(cell: TCell, t: TMessages, locale: TLocale): TCellDescription {
  const suitabilityPercent = Math.round(clamp(cell.suitability, 0, 1) * 100);
  const temperatureC = Math.round(-12 + cell.temperature * 44);
  const precipitationPercent = Math.round(cell.precipitation * 100);
  const rainShadowPercent = Math.round(cell.rainShadow * 100);
  const riverState = cell.downstreamId === null ? t.cell.riverMouth : t.cell.riverYes;

  return {
    terrainType: t.landform[cell.landform],
    elevation: formatDecimal(cell.elevation, 3, locale),
    biome: t.biome[cell.biome],
    flow: formatDecimal(cell.flow, 2, locale),
    suitability: `${suitabilityPercent}%`,
    population: formatNumber(cell.population, locale),
    riverState: cell.isRiver ? riverState : t.cell.riverNo,
    temperature: fill(t.cell.celsius, { value: temperatureC }),
    precipitation: `${precipitationPercent}%`,
    rainShadow: `${rainShadowPercent}%`,
    nationId: cell.nationId !== null ? String(cell.nationId) : t.cell.none,
    provinceId: cell.provinceId !== null ? String(cell.provinceId) : t.cell.none,
    ethnicId: cell.ethnicId !== null ? String(cell.ethnicId) : t.cell.none,
    zoneType: t.cell.zones[cell.zoneType],
  };
}
