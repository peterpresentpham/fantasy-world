'use client';

import { RefObject, useEffect } from 'react';
import { SHARPEN_DELAY_MS, SHARPEN_MARGIN, SHARPEN_MAX_PIXELS } from 'src/configs/map/viewport';
import { renderTopDown, TTopDownInputs } from 'src/services/rendering';
import { clamp } from 'src/services/utils/math';
import { visibleFraction } from 'src/services/utils/viewport';
import { useViewportStore } from 'src/store/viewportStore';

type TProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  topDownInputs: TTopDownInputs;
  /** only the flat map has a sharp copy */
  isFlat: boolean;
  fontReady: boolean;
};

/** Draws the visible part of the map at screen resolution. Returns false when it adds nothing. */
function drawVisiblePart(canvas: HTMLCanvasElement, inputs: TTopDownInputs) {
  const { viewport, layerSize, frameSize } = useViewportStore.getState();
  const { width, height, cells } = inputs.mesh;
  if (cells.length === 0 || layerSize.width <= 1) return false;

  const pixelRatio = window.devicePixelRatio || 1;
  let resolution = (layerSize.width / width) * viewport.scale * pixelRatio;
  // The whole-map picture already has this much
  if (resolution <= pixelRatio * 1.05) return false;

  const seen = visibleFraction(viewport, layerSize, frameSize);
  const left = clamp(seen.left - seen.width * SHARPEN_MARGIN, 0, 1);
  const top = clamp(seen.top - seen.height * SHARPEN_MARGIN, 0, 1);
  const right = clamp(seen.left + seen.width * (1 + SHARPEN_MARGIN), 0, 1);
  const bottom = clamp(seen.top + seen.height * (1 + SHARPEN_MARGIN), 0, 1);
  const worldWidth = (right - left) * width;
  const worldHeight = (bottom - top) * height;
  resolution = Math.min(resolution, Math.sqrt(SHARPEN_MAX_PIXELS / (worldWidth * worldHeight)));

  canvas.width = Math.round(worldWidth * resolution);
  canvas.height = Math.round(worldHeight * resolution);
  const context = canvas.getContext('2d');
  if (!context) return false;
  const x = left * width;
  const y = top * height;
  context.setTransform(resolution, 0, 0, resolution, -x * resolution, -y * resolution);

  // Colours change slowly, so half the resolution looks the same and takes a quarter of the time
  const rasterScale = Math.max(1, resolution / 2);
  renderTopDown(context, inputs, {
    zoom: viewport.scale,
    raster: {
      x,
      y,
      scale: rasterScale,
      width: Math.ceil(worldWidth * rasterScale),
      height: Math.ceil(worldHeight * rasterScale),
    },
  });

  Object.assign(canvas.style, {
    left: `${left * 100}%`,
    top: `${top * 100}%`,
    width: `${(right - left) * 100}%`,
    height: `${(bottom - top) * 100}%`,
  });
  return true;
}

/**
 * Keeps the visible part sharp at any zoom. While the map moves, the last sharp picture moves with
 * it; a new one is drawn once the view rests.
 */
export default function useMapDetailCanvas({
  canvasRef,
  topDownInputs,
  isFlat,
  fontReady,
}: TProps) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // What it shows is out of date; the whole-map picture below is already redrawn
    canvas.hidden = true;
    if (!isFlat) return;

    let timer = 0;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        canvas.hidden = !drawVisiblePart(canvas, topDownInputs);
      }, SHARPEN_DELAY_MS);
    };
    schedule();
    const unsubscribe = useViewportStore.subscribe((state, previous) => {
      const isSameView =
        state.viewport === previous.viewport &&
        state.frameSize === previous.frameSize &&
        state.layerSize === previous.layerSize;
      if (!isSameView) schedule();
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [canvasRef, topDownInputs, isFlat, fontReady]);
}
