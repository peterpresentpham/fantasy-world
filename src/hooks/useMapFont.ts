'use client';

import { useEffect, useState } from 'react';
import { getMapFontFamily } from 'src/services/rendering/canvas/text';

/** Turns true once the map's lettering has loaded; canvases must be drawn again then. */
export default function useMapFont() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    document.fonts
      .load(`16px ${getMapFontFamily()}`)
      .catch(() => [])
      .then(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return ready;
}
