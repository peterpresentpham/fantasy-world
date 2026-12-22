'use client';

import { useEffect, useState } from 'react';
import { getMapFontFamily } from 'src/services/rendering/canvas/text';
import useI18n from './useI18n';

/**
 * Turns true once the map's lettering has loaded; canvases must be drawn again then. Vietnamese
 * uses another font (globals.css), so it turns false and loads again when the language changes.
 */
export default function useMapFont() {
  const { locale } = useI18n();
  const [readyFor, setReadyFor] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    // The new font variables apply once useDocumentLocale has set `data-locale`
    const frame = requestAnimationFrame(() => {
      document.fonts
        .load(`16px ${getMapFontFamily()}`)
        .catch(() => [])
        .then(() => {
          if (active) setReadyFor(locale);
        });
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [locale]);
  return readyFor === locale;
}
