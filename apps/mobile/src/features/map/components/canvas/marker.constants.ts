/** Imports nothing: `apps/mobile/scripts/export-marker-icons.mjs` loads this file under Node's type stripping. */

export const BUS_STOP_DOT = { disc: 24, canvas: 36 } as const;

export const ROUTE_STOP_DOT = { disc: 8, ring: 1.5, canvas: 32 } as const;

export const BUS_STOP_PIN = { width: 36, height: 48 } as const;

export const LABEL_BOX = { height: 28, paddingX: 8, textSize: 12, radius: 4, border: 1, bakedWidth: 112 } as const;

export const STOP_CAPTION_SIZE = 11;
export const FOCUSED_CAPTION_SIZE = 12;

export const PIN_WIDTH = 22;

export const PIN_HEIGHT = 30;

export const DOT_DIAMETER = 18;

export const DOT_CANVAS_RATIO = 28 / 18;

export const BADGED_CIRCLE = { circle: 16, canvas: 24, badge: 11, ring: 1.2, offset: 6, textSize: 7.5 } as const;

export const BADGE_COUNT_MAX = 9;

export const SELECTED_Z = 1000;

export const NUMBER_CIRCLE_SIZE = 16;

export const NUMBER_CIRCLE_TEXT_RATIO = 7 / 16;

export const LABEL_Z_INDEX = 100000;

export const CAPTION_COLS = { textLabel: 14, placeDot: 16 } as const;

export const CAPTION_MAX_LINES = 2;

/** `0` turns off the SDK's wrapper, which may not break text without spaces; `wrapMarkerLabel` breaks lines instead. */
export const NO_NATIVE_WRAP = 0;

export const TIP_ANCHOR = { x: 0.5, y: 1 } as const;

/** Markers sit at a global z of 200000 and the location overlay at 300000, so a label covers the stop pins beside it and never the user's own position. */
export const LABEL_GLOBAL_Z = 250000;

export const DEFAULT_LABEL_GAP = 4;

export const DEFAULT_STROKE = 4;
