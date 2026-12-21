export const TOSSFACE_LINE_HEIGHT_EM = 1.25;

export function tossfaceLineHeight(fontSize: number): number {
  return Math.round(fontSize * TOSSFACE_LINE_HEIGHT_EM);
}
