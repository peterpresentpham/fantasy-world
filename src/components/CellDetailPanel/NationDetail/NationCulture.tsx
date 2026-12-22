'use client';

import { useMemo } from 'react';
import BlurCard from 'src/components/BlurCard';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import { TECH_FIELDS } from 'src/configs/map/culture';
import useI18n from 'src/hooks/useI18n';
import { getReligionAt, getTechAt } from 'src/services/culture/cultureMesh';
import { getEraIndex } from 'src/services/culture/technology';
import { fill, formatNumber } from 'src/services/utils/i18n';
import { TWorldCulture } from 'src/types/culture';
import { TCell, TNation } from 'src/types/global';

type TProps = {
  nation: TNation;
  /** its land cells */
  cells: TCell[];
  culture: TWorldCulture;
};

/** The faiths a nation follows today and how far its knowledge has come. */
export default function NationCulture({ nation, cells, culture }: TProps) {
  const { locale, t } = useI18n();
  const faiths = useMemo(() => {
    const people = new Map<number, number>();
    let total = 0;
    for (const cell of cells) {
      const religionId = getReligionAt(culture, cell.id, PRESENT_YEAR);
      people.set(religionId, (people.get(religionId) ?? 0) + cell.population);
      total += cell.population;
    }
    return [...people]
      .map(([religionId, count]) => ({ religionId, share: count / Math.max(1, total) }))
      .sort((a, b) => b.share - a.share);
  }, [cells, culture]);
  const levels = getTechAt(culture, nation.id, PRESENT_YEAR);

  const percent = (share: number) =>
    formatNumber(share, locale, { style: 'percent', maximumFractionDigits: 0 });
  const courtFaith =
    nation.capitalCellId === null ? -1 : getReligionAt(culture, nation.capitalCellId, PRESENT_YEAR);
  const religion = courtFaith >= 0 ? culture.religions[courtFaith] : null;
  const ownShare = faiths.find(({ religionId }) => religionId === courtFaith)?.share ?? 0;
  const others = faiths
    .filter(({ religionId, share }) => religionId >= 0 && religionId !== courtFaith && share > 0.02)
    .slice(0, 2)
    .map(({ religionId, share }) => `${culture.religions[religionId].name} (${percent(share)})`);
  const known = levels
    ? TECH_FIELDS.flatMap((field, index) =>
        t.culture.inventions[field].slice(0, Math.floor(levels[index]))
      )
    : [];

  return (
    <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
      <BlurCard title={t.culture.religionTitle}>
        {religion ? (
          <>
            <p className="text-base font-medium first-letter:uppercase">
              {fill(t.culture.stateReligion, { religion: religion.name })}
            </p>
            <p className="text-muted-foreground text-xs">
              {fill(t.culture.holyCity, {
                kind: t.culture.kinds[religion.kind],
                city: religion.holyCityName,
                year: religion.foundedYear,
              })}{' '}
              {religion.tenet}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              {fill(t.culture.followers, { share: percent(ownShare) })}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground text-xs">{t.culture.noStateReligion}</p>
        )}
        {others.length > 0 && (
          <p className="text-muted-foreground text-xs">
            {fill(t.culture.others, { list: others.join(', ') })}
          </p>
        )}
        {courtFaith >= 0 && faiths.some(({ religionId }) => religionId < 0) && (
          <p className="text-muted-foreground text-xs">
            {fill(t.culture.folkFollowers, {
              share: percent(faiths.find(({ religionId }) => religionId < 0)?.share ?? 0),
            })}
          </p>
        )}
      </BlurCard>
      <BlurCard title={t.culture.technologyTitle}>
        {levels ? (
          <>
            <p className="text-base font-medium">{t.culture.eras[getEraIndex(levels)]}</p>
            <ul className="mt-1 space-y-1">
              {TECH_FIELDS.map((field, index) => (
                <li
                  key={field}
                  className="grid grid-cols-[7rem_1fr] items-center gap-2 text-xs"
                  title={fill(t.culture.levelOf, {
                    field: t.culture.fields[field],
                    level: formatNumber(levels[index], locale, { maximumFractionDigits: 1 }),
                  })}
                >
                  <span className="text-muted-foreground truncate">{t.culture.fields[field]}</span>
                  <span className="bg-muted h-1.5 overflow-hidden rounded-full">
                    <span
                      className="bg-primary block h-full rounded-full"
                      style={{ width: `${(levels[index] / 5) * 100}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-2 text-xs first-letter:uppercase">
              {known.length > 0
                ? fill(t.culture.known, { list: known.join(', ') })
                : t.culture.nothingKnown}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground text-xs">{t.culture.nothingKnown}</p>
        )}
      </BlurCard>
    </div>
  );
}
