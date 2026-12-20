'use client';

import { MAX_GUESSES } from 'src/configs/map/daily';
import useDailyPuzzle from 'src/hooks/useDailyPuzzle';
import useWorldLore from 'src/hooks/useWorldLore';
import { HEAT_COLORS } from 'src/services/rendering/canvas/daily';
import { useDailyStore } from 'src/store/dailyStore';

export default function CapitalGame() {
  const puzzle = useDailyPuzzle();
  const lore = useWorldLore();
  const capital = useDailyStore((s) => s.result?.capital);
  if (!puzzle || !capital) return null;
  if (!puzzle.target) return <p className="text-sm">There is no capital to find today.</p>;

  const { name, id } = puzzle.target;
  const capitalName = lore?.nations.get(id)?.capitalName;
  const left = MAX_GUESSES - capital.guesses.length;

  return (
    <div className="space-y-2">
      <p className="text-sm">
        Where is the capital of <strong>{name}</strong>? Click the map to guess.
      </p>
      {capital.guesses.length > 0 && (
        <ol aria-label="Guesses" className="space-y-1">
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
                ? 'You found it!'
                : `${guess.distance} leagues away, go ${guess.direction}`}
            </li>
          ))}
        </ol>
      )}
      <p role="status" className="text-muted-foreground text-xs">
        {capital.finished
          ? `${capital.solved ? 'Well done' : 'Out of guesses'}. The capital is ${capitalName ?? 'marked on the map'}.`
          : `${left} ${left === 1 ? 'guess' : 'guesses'} left`}
      </p>
    </div>
  );
}
