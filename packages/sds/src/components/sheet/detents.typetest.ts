import type { SheetPosition } from './detents';

const covered = { kind: 'covered', height: 300 } as const;
const taller = { kind: 'covered', height: 500 } as const;
const page = { kind: 'page' } as const;

export const stopsTypeTests: readonly SheetPosition[] = [
  { kind: 'stops', stops: [covered, taller], initialIndex: 0 },
  { kind: 'stops', stops: [covered, page], initialIndex: 0 },
  { kind: 'stops', stops: [covered, taller, page], initialIndex: 0 },
  // @ts-expect-error a page may only be last
  { kind: 'stops', stops: [page, covered], initialIndex: 0 },
  // @ts-expect-error a page may only be last
  { kind: 'stops', stops: [covered, page, taller], initialIndex: 0 },
  // @ts-expect-error one stop is no sheet to move between
  { kind: 'stops', stops: [covered], initialIndex: 0 },
];

export const expandableTypeTests: readonly SheetPosition[] = [
  { kind: 'expandable', detents: ['small', 'medium'] },
  { kind: 'expandable', detents: ['small', 'large'], initial: 'large' },
  { kind: 'expandable', detents: ['medium', 'large'], initial: 'medium' },
  { kind: 'expandable', detents: ['small', 'medium', 'large'], initial: 'large' },
  // @ts-expect-error `initial` has to be one of the detents
  { kind: 'expandable', detents: ['small', 'medium'], initial: 'large' },
  // @ts-expect-error `initial` has to be one of the detents
  { kind: 'expandable', detents: ['medium', 'large'], initial: 'small' },
  // @ts-expect-error the detents run low to high
  { kind: 'expandable', detents: ['large', 'small'] },
  // @ts-expect-error a sheet that expands has two detents at least
  { kind: 'expandable', detents: ['small'] },
];
