'use client';

import { MAX_GUESSES } from 'src/configs/map/daily';
import useDailyPuzzle from 'src/hooks/useDailyPuzzle';
import useWorldLore from 'src/hooks/useWorldLore';
import { HEAT_COLORS } from 'src/services/rendering/canvas/daily';
import { escapeHtml, fill } from 'src/services/utils/i18n';
import { useDailyStore } from 'src/store/dailyStore';
import useI18n from 'src/hooks/useI18n';

export default function CapitalGame() {
  const { t } = useI18n();
  const puzzle = useDailyPuzzle();
  const lore = useWorldLore();
  const capital = useDailyStore((s) => s.result?.capital);
  if (!puzzle || !capital) return null;
  if (!puzzle.target) return <p className="text-sm">{t.daily.noCapital}</p>;

  const { name, id } = puzzle.target;
  const capitalName = lore?.nations.get(id)?.capitalName;
  const left = MAX_GUESSES - capital.guesses.length;

  return (
    <div className="space-y-2">
      <p
        className="text-sm"
        dangerouslySetInnerHTML={{
          __html: fill(t.daily.capitalQuestion, { name: escapeHtml(name) }),
        }}
      />
      {capital.guesses.length > 0 && (
        <ol aria-label={t.daily.guesses} className="space-y-1">
          {capital.guesses.map((guess, index) => (
            <li key={guess.cellId} className="flex items-center gap-2 text-xs">
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                style={{ backgroundColor: HEAT_COLORS[guess.heat] }}
              >
                {index + 1}
              </span>
              {guess.heat === 'found'
                ? t.daily.found
                : fill(t.daily.away, {
                    distance: guess.distance,
                    direction:
                      t.daily.directions[guess.direction as keyof typeof t.daily.directions] ??
                      guess.direction,
                  })}
            </li>
          ))}
        </ol>
      )}
      <p role="status" className="text-muted-foreground text-xs">
        {capital.finished
          ? fill(t.daily.capitalIs, {
              verdict: capital.solved ? t.daily.wellDone : t.daily.outOfGuesses,
              place: capitalName ?? t.daily.markedOnMap,
            })
          : fill(left === 1 ? t.daily.guessLeft : t.daily.guessesLeft, { count: left })}
      </p>
    </div>
  );
}
