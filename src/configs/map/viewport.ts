export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;
/** zoom factor per wheel delta pixel (exponential, so zooming in and out is symmetric) */
export const WHEEL_ZOOM_SENSITIVITY = 0.0015;
/** zoom factor for the +/- buttons and keys */
export const STEP_ZOOM_FACTOR = 1.25;
/** pointer travel (px) before a press becomes a pan instead of a click */
export const DRAG_THRESHOLD_PX = 4;

/** Zoom from which the thinnest river stretches are drawn. */
export const MINOR_RIVER_ZOOM = 1.5;
/** River stretches thinner than this are hidden until `MINOR_RIVER_ZOOM`. */
export const MINOR_RIVER_WIDTH = 0.6;

/** Zoom from which each kind of detail appears on the map. */
export const ROAD_ZOOM = 1.6;
export const TOWN_ZOOM = 1.8;
export const CITY_NAME_ZOOM = 1.8;
export const RIVER_NAME_ZOOM = 2.2;
export const VILLAGE_ZOOM = 3;
export const VILLAGE_NAME_ZOOM = 4;
/** Wait after the last pan or zoom step before the visible part is drawn sharp again. */
export const SHARPEN_DELAY_MS = 140;
/** Extra world drawn around the visible part, as a share of it, so a short pan stays sharp. */
export const SHARPEN_MARGIN = 0.12;
/** Upper limit for the sharp picture, to keep big screens and phones responsive. */
export const SHARPEN_MAX_PIXELS = 9_000_000;
