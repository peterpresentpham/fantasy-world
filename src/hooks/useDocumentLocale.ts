'use client';

import { useEffect } from 'react';
import useI18n from './useI18n';

/** Keeps `<html lang>` and the font switch in globals.css on the language on screen. */
export default function useDocumentLocale() {
  const { locale } = useI18n();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dataset.locale = locale;
  }, [locale]);
}
