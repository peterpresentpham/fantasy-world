'use client';

import { useSyncExternalStore } from 'react';
import { getMessages } from 'src/services/utils/i18n';
import { useUiStore } from 'src/store/uiStore';
import { TLocale } from 'src/types/i18n';

const readLocale = () => useUiStore.getState().locale;
// The server renders English; the saved language takes over right after hydration
const serverLocale = (): TLocale => 'en';

/** The language on screen and its texts. */
export default function useI18n() {
  const locale = useSyncExternalStore(useUiStore.subscribe, readLocale, serverLocale);
  return { locale, t: getMessages(locale) };
}
