const HH_MM_TEXT_WIDTH = 50;
const BUSES_HEADER_WIDTH = 32;
const FOUR_GLYPH_LABEL_WIDTH = 44;

export const TIMETABLE_COLUMNS = {
  time: HH_MM_TEXT_WIDTH,
  route: 56,
  count: BUSES_HEADER_WIDTH,
  notesInset: 10,
  crowding: FOUR_GLYPH_LABEL_WIDTH,
} as const;

export const STOP_DOT = { size: 7, border: 1.5 } as const;

const RAIL_WIDTH = 2;
export const DOT_COLUMN = 16;
export const RAIL = { width: RAIL_WIDTH, left: (DOT_COLUMN - RAIL_WIDTH) / 2 } as const;
