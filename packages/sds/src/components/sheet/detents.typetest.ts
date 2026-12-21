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
