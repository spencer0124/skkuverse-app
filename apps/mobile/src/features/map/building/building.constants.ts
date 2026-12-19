/** CONTRACT(skkuverse-server): skkuverse-server/src/building/building.constants.ts lists the kinds in display order, `other` last. */
export const FACILITY_KINDS = [
  'printer',
  'cafe',
  'convenienceStore',
  'store',
  'atm',
  'vendingMachine',
  'aed',
  'other',
] as const;

/** WHY: the global search and the search inside a building wait the same time after the last keystroke. */
export const SEARCH_DEBOUNCE_MS = 500;
