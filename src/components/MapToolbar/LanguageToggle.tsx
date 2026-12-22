'use client';

import { Languages } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import useI18n from 'src/hooks/useI18n';
import { useUiStore } from 'src/store/uiStore';

export default function LanguageToggle() {
  const { locale, t } = useI18n();
  const setLocale = useUiStore((s) => s.setLocale);

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      lang={locale === 'vi' ? 'en' : 'vi'}
      aria-label={t.toolbar.toOtherLanguageTitle}
      title={t.toolbar.toOtherLanguageTitle}
      onClick={() => setLocale(locale === 'vi' ? 'en' : 'vi')}
    >
      <Languages /> {locale === 'vi' ? 'EN' : 'VI'}
    </Button>
  );
}
