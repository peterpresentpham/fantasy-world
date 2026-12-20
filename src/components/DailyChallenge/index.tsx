'use client';

import { XIcon } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { ButtonGroup } from 'src/components/ui/button-group';
import { useDailyStore } from 'src/store/dailyStore';
import { TDailyGame } from 'src/types/daily';
import CapitalGame from './CapitalGame';
import RouteGame from './RouteGame';
import ShareResult from './ShareResult';

const GAMES: readonly { id: TDailyGame; label: string }[] = [
  { id: 'capital', label: 'Find the capital' },
  { id: 'route', label: 'Cheapest route' },
];

/** Takes the place of the toolbar while the world of the day is on the map. */
export default function DailyChallenge() {
  const game = useDailyStore((s) => s.game);
  const setGame = useDailyStore((s) => s.setGame);
  const result = useDailyStore((s) => s.result);
  const closeChallenge = useDailyStore((s) => s.closeChallenge);
  if (!result) return null;

  return (
    <section
      aria-label="Daily challenge"
      className="fantasy-glass-strong absolute inset-x-2 top-2 z-30 flex flex-col gap-2 rounded-xl p-3 shadow-lg sm:inset-x-auto sm:top-3 sm:left-3 sm:w-80"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg leading-tight">World of the day</h2>
          <p className="text-muted-foreground text-xs">{result.dateKey}, the same for everyone</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Leave the daily challenge"
          title="Back to your own world"
          onClick={closeChallenge}
        >
          <XIcon />
        </Button>
      </div>
      <ButtonGroup aria-label="Daily games">
        {GAMES.map(({ id, label }) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={game === id ? 'default' : 'ghost'}
            aria-pressed={game === id}
            onClick={() => setGame(id)}
          >
            {label}
          </Button>
        ))}
      </ButtonGroup>
      {game === 'capital' ? <CapitalGame /> : <RouteGame />}
      <ShareResult />
    </section>
  );
}
