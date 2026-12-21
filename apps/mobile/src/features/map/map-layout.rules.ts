import { CHIP_ROW_HEIGHT, MAP_TOP_INSET_GAP, MAP_TOP_ROW_GAP } from './map-layout.constants';

export function controlsBottomOf(
  chrome: 'world' | 'taskField',
  c: { topInset: number; toolbarHeight: number; chipRow: boolean },
): number {
  const chips = chrome === 'world' && c.chipRow ? MAP_TOP_ROW_GAP + CHIP_ROW_HEIGHT : 0;
  return c.topInset + MAP_TOP_INSET_GAP + c.toolbarHeight + chips + MAP_TOP_ROW_GAP;
}

export function modalCardBottomGapOf(
  glass: boolean,
  heights: { window: number; container: number },
  floatInset: number,
): number | null {
  if (!glass) return null;
  return heights.container > 0 ? heights.window - heights.container + floatInset : floatInset;
}
