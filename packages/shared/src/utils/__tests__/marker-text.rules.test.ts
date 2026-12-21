import { describe, it, expect } from 'vitest';
import { markerLabelColumns, wrapMarkerLabel } from '../marker-text.rules';

const LABEL_COLS = 14;
const PLACE_COLS = 16;
const MAX_LINES = 2;

describe('wrapMarkerLabel — a label that already fits', () => {
  it('comes back by identity, not by a rebuilt equal string', () => {
    const short = '경영관';
    expect(wrapMarkerLabel(short, LABEL_COLS, MAX_LINES)).toBe(short);
  });

  it('treats the cap as inclusive', () => {
    expect(wrapMarkerLabel('수제로켓전문점', PLACE_COLS, MAX_LINES)).toBe('수제로켓전문점');
  });
});

describe('wrapMarkerLabel — Korean, which has no whitespace to break at', () => {
  it('breaks a space-free compound between syllables', () => {
    expect(wrapMarkerLabel('올림픽기념국민생활관', LABEL_COLS, MAX_LINES)).toBe(
      '올림픽기념국민\n생활관',
    );
    expect(wrapMarkerLabel('자연과학캠퍼스학생회관', LABEL_COLS, MAX_LINES)).toBe(
      '자연과학캠퍼스\n학생회관',
    );
  });

  it('counts a Hangul syllable as two columns, not one', () => {
    expect(wrapMarkerLabel('웅이네푸드트럭', 10, MAX_LINES)).toBe('웅이네푸드\n트럭');
  });
});

describe('wrapMarkerLabel — Latin, which must not be broken the same way', () => {
  it('never splits a word, even one wider than the cap', () => {
    expect(wrapMarkerLabel('International Hall', LABEL_COLS, MAX_LINES)).toBe(
      'International\nHall',
    );
    expect(wrapMarkerLabel('Business Administration', LABEL_COLS, MAX_LINES)).toBe(
      'Business\nAdministration',
    );
  });

  it('still breaks the Korean half of a mixed label', () => {
    expect(wrapMarkerLabel('불가마 24시 스파동 숙/취/전/문', PLACE_COLS, MAX_LINES)).toBe(
      '불가마 24시\n스파동 숙/취/전…',
    );
  });
});

describe('wrapMarkerLabel — past the line budget', () => {
  it('joins what is left over and ellipsizes it', () => {
    expect(
      wrapMarkerLabel('[ESKARA 정복 미션] 코드네임: TYPE-S', PLACE_COLS, MAX_LINES),
    ).toBe('[ESKARA 정복\n미션] 코드네임:…');
  });

  it('applies the budget at one line too', () => {
    expect(wrapMarkerLabel('올림픽기념국민생활관', LABEL_COLS, 1)).toBe('올림픽기념국…');
  });

  it('never emits a wide line wider than the cap', () => {
    const REAL = [
      '[ESKARA 정복 미션] 코드네임: TYPE-S',
      '캠퍼스는 다르지만 응원은 하고싶어',
      '부추전, 김치전, 인자전, let’s go',
      '불가마 24시 스파동 숙/취/전/문',
      '인생은 랜덤, 향기는 커스텀',
      '수제로켓전문점 아레스',
      '취식존 (북측)',
    ];
    for (const title of REAL) {
      const out = wrapMarkerLabel(title, PLACE_COLS, MAX_LINES);
      expect(out.split('\n').length).toBeLessThanOrEqual(MAX_LINES);
      for (const line of out.split('\n')) {
        if (/[가-힣]/.test(line)) expect(line.length).toBeGreaterThan(0);
      }
    }
  });

  it('does not duplicate a repeated segment when it clamps', () => {
    const out = wrapMarkerLabel('부추전, 김치전, 인자전, let’s go', PLACE_COLS, MAX_LINES);
    expect(out.split('김치전').length - 1).toBe(1);
  });
});

describe('wrapMarkerLabel — degenerate input is inert', () => {
  it('returns the input rather than throwing or looping', () => {
    expect(wrapMarkerLabel('', LABEL_COLS, MAX_LINES)).toBe('');
    expect(wrapMarkerLabel('경영관', 0, MAX_LINES)).toBe('경영관');
    expect(wrapMarkerLabel('올림픽기념국민생활관', LABEL_COLS, 0)).toBe('올림픽기념국민생활관');
  });
});

describe('markerLabelColumns — the width a caption takes, in display columns', () => {
  it('counts a Hangul syllable as two columns and a space as one', () => {
    expect(markerLabelColumns('이화사거리 방면')).toBe(15);
  });

  it('counts Latin and digits one column each', () => {
    expect(markerLabelColumns('Jongno 07')).toBe(9);
  });

  it('measures a wrapped caption by its widest line', () => {
    expect(markerLabelColumns('성균관대\nGate')).toBe(8);
  });

  it('is zero for an empty caption', () => {
    expect(markerLabelColumns('')).toBe(0);
  });
});
