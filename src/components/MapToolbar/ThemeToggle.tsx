'use client';

import { Moon, ScrollText } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { useUiStore } from 'src/store/uiStore';
import useI18n from 'src/hooks/useI18n';

export default function ThemeToggle() {
  const { t } = useI18n();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const parchment = theme === 'parchment';

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={parchment ? t.toolbar.toDarkTheme : t.toolbar.toParchmentTheme}
      title={parchment ? t.toolbar.darkTheme : t.toolbar.parchmentTheme}
      aria-pressed={parchment}
      onClick={() => setTheme(parchment ? 'dark' : 'parchment')}
    >
      {parchment ? <Moon /> : <ScrollText />}
    </Button>
  );
}
