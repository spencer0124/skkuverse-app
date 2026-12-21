export type SheetDetent = 'small' | 'medium' | 'large';

/** Gorhom does not sort snap points, which must ascend, so the detents run low to high, and `initial` is one of them. */
export type ExpandableDetents =
  | { detents: readonly ['small', 'medium']; initial?: 'small' | 'medium' }
  | { detents: readonly ['small', 'large']; initial?: 'small' | 'large' }
  | { detents: readonly ['medium', 'large']; initial?: 'medium' | 'large' }
  | { detents: readonly ['small', 'medium', 'large']; initial?: SheetDetent };

export type SheetPosition =
  | ({ kind: 'expandable'; heights?: Partial<Record<'small' | 'medium', string | number>> } & ExpandableDetents)
  | { kind: 'stuck'; detent: SheetDetent }
  | { kind: 'stuck'; height: string | number }
  | { kind: 'fit' }
  /** Gorhom snaps on every change of `initialIndex`, so a host that swaps stops under one sheet holds it constant. */
  | { kind: 'stops'; stops: readonly [CoveredStop, ...CoveredStop[], SheetStop]; initialIndex: number };

export interface CoveredStop {
  kind: 'covered';
  height: number | `${number}%`;
  label?: string;
  fill?: number;
}

export interface PageStop {
  kind: 'page';
  label?: string;
  fill?: number;
}

export type SheetStop = CoveredStop | PageStop;

export function endsInPage(position: SheetPosition): boolean {
  return position.kind === 'stops' && position.stops[position.stops.length - 1]?.kind === 'page';
}

export function detentAttachesAtTop(detent: SheetDetent): detent is 'large' {
  return detent === 'large';
}

export function attachesAtTop(position: SheetPosition): boolean {
  switch (position.kind) {
    case 'stops':
      return endsInPage(position);
    case 'fit':
      return false;
    case 'stuck':
      return 'detent' in position && detentAttachesAtTop(position.detent);
    case 'expandable':
      return detentAttachesAtTop(position.detents[position.detents.length - 1]);
  }
}

export const SHEET_DETENT_PERCENT: Readonly<Record<'small' | 'medium', number>> = {
  small: 45,
  medium: 65,
};

export const SHEET_LARGE_PERCENT_FALLBACK = 92;

export function largeHeightOf(containerHeight: number, topInset: number, pageAtTop: boolean): number | null {
  if (containerHeight <= 0) return null;
  return pageAtTop ? containerHeight : containerHeight - topInset;
}

export function detentSnapPoint(
  detent: SheetDetent,
  largeHeight: number | null,
  overrides?: Partial<Record<'small' | 'medium', string | number>>,
): string | number {
  if (detentAttachesAtTop(detent)) {
    return largeHeight != null && largeHeight > 0
      ? largeHeight
      : `${SHEET_LARGE_PERCENT_FALLBACK}%`;
  }
  return overrides?.[detent] ?? `${SHEET_DETENT_PERCENT[detent]}%`;
}

export interface ResolvedSheetPosition {
  snapPoints: (string | number)[] | undefined;
  enableDynamicSizing: boolean;
  initialIndex: number;
  lastIndex: number;
  stopLabels: readonly (string | undefined)[];
  fillByIndex: readonly number[] | null;
  attachesAtTop: boolean;
  movesBetweenDetents: boolean;
}

/** Gorhom measures a detached card's snap points from a bottom edge raised by `bottomInset`, so covered heights take `floatGap` off. */
export function resolveSheetPosition(
  position: SheetPosition,
  largeHeight: number | null,
  floatGap = 0,
): ResolvedSheetPosition {
  if (position.kind === 'stops') {
    const { stops } = position;
    const gap = attachesAtTop(position) ? 0 : floatGap;
    return {
      snapPoints: stops.map((stop) => {
        if (stop.kind === 'page') {
          return largeHeight != null && largeHeight > 0 ? largeHeight : `${SHEET_LARGE_PERCENT_FALLBACK}%`;
        }
        return typeof stop.height === 'number' ? stop.height - gap : stop.height;
      }),
      // Gorhom inserts a dynamic detent when this is true, which would shift every index the host reads by name.
      enableDynamicSizing: false,
      initialIndex: position.initialIndex,
      lastIndex: stops.length - 1,
      stopLabels: stops.map((stop) => stop.label),
      fillByIndex: stops.some((stop) => stop.fill !== undefined) ? stops.map((stop) => stop.fill ?? 0) : null,
      attachesAtTop: attachesAtTop(position),
      movesBetweenDetents: stops.length > 1,
    };
  }

  if (position.kind === 'fit') {
    return {
      snapPoints: undefined,
      enableDynamicSizing: true,
      initialIndex: 0,
      lastIndex: 0,
      stopLabels: [],
      fillByIndex: null,
      attachesAtTop: false,
      movesBetweenDetents: false,
    };
  }

  if (position.kind === 'stuck') {
    return {
      snapPoints: [
        'detent' in position
          ? detentSnapPoint(position.detent, largeHeight)
          : position.height,
      ],
      enableDynamicSizing: false,
      initialIndex: 0,
      lastIndex: 0,
      stopLabels: [],
      fillByIndex: null,
      attachesAtTop: attachesAtTop(position),
      movesBetweenDetents: false,
    };
  }

  const { heights } = position;
  const detents: readonly SheetDetent[] = position.detents;
  const initial: SheetDetent | undefined = position.initial;
  const requested = initial != null ? detents.indexOf(initial) : 0;
  return {
    snapPoints: detents.map((d) => detentSnapPoint(d, largeHeight, heights)),
    enableDynamicSizing: false,
    initialIndex: requested === -1 ? 0 : requested,
    lastIndex: detents.length - 1,
    stopLabels: [],
    fillByIndex: null,
    attachesAtTop: attachesAtTop(position),
    movesBetweenDetents: true,
  };
}

export function steppedDetentIndex(
  index: number,
  lastIndex: number,
  step: 'increment' | 'decrement',
): number | null {
  const nearest = Math.max(-1, Math.round(index));
  const next = step === 'increment' ? nearest + 1 : nearest - 1;
  return next < 0 || next > lastIndex ? null : next;
}

export function pageSpacerHeight(topInset: number, handleHeight: number): number {
  return Math.max(0, topInset - handleHeight);
}
