'use client';

import { Trophy } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { useDailyStore } from 'src/store/dailyStore';

export default function DailyButton() {
  const openChallenge = useDailyStore((s) => s.openChallenge);
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label="Daily challenge"
      title="Play the world of the day"
      onClick={openChallenge}
    >
      <Trophy />
    </Button>
  );
}
