'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from 'src/components/ui/button';
import { createShareText, getLiveStreak } from 'src/services/daily/results';
import { fill } from 'src/services/utils/i18n';
import { useDailyStore } from 'src/store/dailyStore';
import useI18n from 'src/hooks/useI18n';

const COPIED_MS = 1800;

/** The streak, and the result as text to paste into a chat. */
export default function ShareResult() {
  const { t } = useI18n();
  const result = useDailyStore((s) => s.result);
  const streak = useDailyStore((s) => s.streak);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!result || (!result.capital.finished && !result.route.finished)) return null;
  const count = getLiveStreak(streak, result.dateKey);
  const text = createShareText(result, count, window.location.origin, t);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt(t.daily.copyPrompt, text);
    }
  }

  return (
    <div className="border-border flex items-center justify-between gap-2 border-t pt-2">
      <p className="text-muted-foreground text-xs">
        {fill(count === 1 ? t.daily.streakDay : t.daily.streakDays, { count, best: streak.best })}
      </p>
      <Button type="button" size="sm" variant="secondary" onClick={copy}>
        {copied ? <Check /> : <Copy />} {copied ? t.daily.copied : t.daily.copyResult}
      </Button>
    </div>
  );
}
