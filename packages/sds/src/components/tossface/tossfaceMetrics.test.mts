import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOSSFACE_LINE_HEIGHT_EM, tossfaceLineHeight } from './tossfaceMetrics.ts';

const FONT = new URL('../../../../../apps/mobile/assets/fonts/TossFaceFontMac.ttf', import.meta.url);

function lineHeightEmOf(file: Buffer): number {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const tables = new Map<string, number>();
  for (let i = 0; i < view.getUint16(4); i++) {
    const record = 12 + i * 16;
    tables.set(String.fromCharCode(...file.subarray(record, record + 4)), view.getUint32(record + 8));
  }
  const unitsPerEm = view.getUint16(tables.get('head')! + 18);
  const hhea = tables.get('hhea')!;
  const ascender = view.getInt16(hhea + 4);
  const descender = view.getInt16(hhea + 6);
  const lineGap = view.getInt16(hhea + 8);
  return (ascender - descender + lineGap) / unitsPerEm;
}

describe('tossfaceLineHeight', () => {
  it("is the font's own line height, so a sized emoji keeps the line box it would draw without one", () => {
    assert.equal(TOSSFACE_LINE_HEIGHT_EM, Math.round(lineHeightEmOf(readFileSync(FONT)) * 100) / 100);
  });

  it('rounds the line box of a size to whole points', () => {
    assert.equal(tossfaceLineHeight(15), 19);
    assert.equal(tossfaceLineHeight(26), 33);
    assert.equal(tossfaceLineHeight(40), 50);
  });
});
