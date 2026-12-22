'use client';

import { Trophy } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { useDailyStore } from 'src/store/dailyStore';
import useI18n from 'src/hooks/useI18n';

export default function DailyButton() {
  const { t } = useI18n();
  const openChallenge = useDailyStore((s) => s.openChallenge);
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label={t.toolbar.daily}
      title={t.toolbar.dailyTitle}
      onClick={openChallenge}
    >
      <Trophy />
    </Button>
  );
}
