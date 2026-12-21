export const SHEET_FLOAT_INSET = 8;

export const SHEET_HANDLE_HEIGHT = 22;

export const SHEET_RADIUS_FLOATING = 32;

export const SHEET_RADIUS_ATTACHED = 20;

export const DISPLAY_CORNER_RADIUS = 62;

export interface SheetChrome {
  progress: number;
  sideInset: number;
  radius: number;
  fillOpacity: number;
  handleOpacity: number;
}

const ATTACHED: SheetChrome = {
  progress: 1,
  sideInset: 0,
  radius: SHEET_RADIUS_ATTACHED,
  fillOpacity: 1,
  handleOpacity: 1,
};

export function sheetPageProgress(index: number, lastIndex: number): number {
  'worklet';
  const raw = index - (lastIndex - 1);
  return raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
}

export const PAGE_RAMP_START = 0.5;

export function sheetPageRamp(index: number, lastIndex: number): number {
  'worklet';
  const raw = (sheetPageProgress(index, lastIndex) - PAGE_RAMP_START) / (1 - PAGE_RAMP_START);
  return raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
}

/** Gorhom's `animatedIndex` goes negative on an over-drag and is -1 before the first layout, so this clamps and the caller handles the unmeasured case. */
export function sheetChromeAt(index: number, lastIndex: number, pageAtTop = false): SheetChrome {
  'worklet';
  if (lastIndex <= 0) {
    return ATTACHED;
  }

  const progress = index <= 0 ? 0 : index >= lastIndex ? 1 : index / lastIndex;

  const fillOpacity = sheetPageProgress(index, lastIndex);
  const page = pageAtTop ? sheetPageRamp(index, lastIndex) : 0;

  const attachedRadius =
    SHEET_RADIUS_FLOATING +
    (SHEET_RADIUS_ATTACHED - SHEET_RADIUS_FLOATING) * progress;

  return {
    progress,
    sideInset: SHEET_FLOAT_INSET * (1 - progress),
    radius: attachedRadius * (1 - page),
    fillOpacity,
    handleOpacity: 1 - page,
  };
}

export function fillAt(index: number, fillByIndex: readonly number[]): number {
  'worklet';
  const last = fillByIndex.length - 1;
  if (last < 0) return 0;
  const clamped = index <= 0 ? 0 : index >= last ? last : index;
  const lower = Math.floor(clamped);
  const upper = Math.min(lower + 1, last);
  const from = fillByIndex[lower] ?? 0;
  const to = fillByIndex[upper] ?? 0;
  return from + (to - from) * (clamped - lower);
}

export function bottomCornerRadius(topRadius: number, bottomGap: number): number {
  'worklet';
  return Math.max(topRadius, DISPLAY_CORNER_RADIUS - bottomGap);
}

export type SheetCardKind = 'attached' | 'floating' | 'travelling';

export interface SheetCardShape {
  readonly top: number;
  readonly bottom: number;
  readonly gap: number | null;
}

const ATTACHED_CARD: SheetCardShape = { top: SHEET_RADIUS_ATTACHED, bottom: 0, gap: null };

export function sheetCardShape(
  kind: SheetCardKind,
  index: number,
  lastIndex: number,
  pageAtTop: boolean,
  floatBottomGap: number,
): SheetCardShape {
  'worklet';
  const page = pageAtTop && lastIndex > 0 ? sheetPageRamp(index, lastIndex) : 0;
  if (kind === 'attached') return page === 0 ? ATTACHED_CARD : { ...ATTACHED_CARD, top: SHEET_RADIUS_ATTACHED * (1 - page) };
  if (kind === 'floating') {
    return {
      top: SHEET_RADIUS_FLOATING * (1 - page),
      bottom: bottomCornerRadius(SHEET_RADIUS_FLOATING, floatBottomGap),
      gap: null,
    };
  }
  const { progress, radius } = sheetChromeAt(index, lastIndex, pageAtTop);
  const gap = floatBottomGap * (1 - progress);
  return { top: radius, bottom: bottomCornerRadius(radius, gap), gap };
}

export const SHEET_CLIP_REACH = DISPLAY_CORNER_RADIUS;

export interface SheetContentFrame {
  /** Gorhom reports 0 or less before it is measured. */
  containerHeight: number;
  bodyTop: number;
  /** Gorhom reports a negative value before it is measured. */
  handleHeight: number;
  contentHeight: number;
}

export interface SheetContentClip {
  top: number;
  bottom: number;
  overhang: number;
}

export function sheetContentClip(
  kind: SheetCardKind,
  index: number,
  lastIndex: number,
  pageAtTop: boolean,
  floatBottomGap: number,
  frame: SheetContentFrame,
): SheetContentClip {
  'worklet';
  const measured = frame.containerHeight > 0;
  const card = sheetCardShape(
    kind === 'travelling' && !measured ? 'attached' : kind,
    index,
    lastIndex,
    pageAtTop,
    floatBottomGap,
  );
  const handle = frame.handleHeight > 0 ? frame.handleHeight : 0;
  const top = card.top > handle ? card.top - handle : 0;
  const bodyEndsAtCard = card.gap === null;
  if (bodyEndsAtCard || frame.contentHeight <= 0) return { top, bottom: card.bottom, overhang: 0 };
  const contentBottom = frame.bodyTop + handle + frame.contentHeight;
  const cardBottom = frame.containerHeight - card.gap;
  const overhang = contentBottom > cardBottom ? contentBottom - cardBottom : 0;
  return { top, bottom: card.bottom, overhang };
}
