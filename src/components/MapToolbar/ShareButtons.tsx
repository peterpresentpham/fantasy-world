'use client';

import { Check, Download, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from 'src/components/ui/button';
import { exportCanvasToPng } from 'src/services/rendering/pipeline/exportPipeline';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import useI18n from 'src/hooks/useI18n';

const COPIED_MS = 1800;

export default function ShareButtons() {
  const { t } = useI18n();
  const seed = useMapExplorerStore((s) => s.seed);
  const threeDim = useMapExplorerStore((s) => s.displaySettings.threeDim);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      window.prompt(t.toolbar.copyPrompt, window.location.href);
    }
  }

  function downloadImage() {
    exportCanvasToPng('map-base-canvas', `fantasy-world-${seed}.png`);
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t.toolbar.copyLink}
        title={t.toolbar.copyLinkTitle}
        onClick={copyLink}
      >
        {copied ? <Check /> : <Link2 />}
      </Button>
      <span role="status" className="sr-only">
        {copied ? t.toolbar.linkCopied : ''}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t.toolbar.downloadImage}
        title={threeDim ? t.toolbar.downloadNeeds2d : t.toolbar.downloadTitle}
        disabled={threeDim}
        onClick={downloadImage}
      >
        <Download />
      </Button>
    </>
  );
}
