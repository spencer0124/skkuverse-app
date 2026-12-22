import { describe, expect, it } from 'vitest';
import {
  TIME_SLOTS,
  formatMinute,
  isNoteValid,
  spotsOfDeparture,
  toDateChoices,
  toDefaultDraft,
  toDepartAt,
  toDraftWithRoute,
  validateDraft,
  type TaxiDraft,
} from './compose.rules';

const kst = (month: number, day: number, hour: number, minute: number) => Date.UTC(2026, month - 1, day, hour - 9, minute);
const NOW = kst(12, 22, 10, 7);

function draft(overrides: Partial<TaxiDraft> = {}): TaxiDraft {
  return {
    route: 'hssc_to_nsc',
    spot: { kind: 'listed', id: 'gate', label: '정문' },
    dateKey: '2026-12-22',
    minute: 11 * 60,
    note: '',
    ...overrides,
  };
}

describe('time slots', () => {
  it('has 144 ten-minute steps from 00:00 to 23:50', () => {
    expect(TIME_SLOTS).toHaveLength(144);
    expect(formatMinute(TIME_SLOTS[0]!)).toBe('00:00');
    expect(formatMinute(TIME_SLOTS[TIME_SLOTS.length - 1]!)).toBe('23:50');
  });
});

describe('toDateChoices', () => {
  it('runs from today to today + 7 in KST, eight days', () => {
    const choices = toDateChoices(NOW);
    expect(choices).toHaveLength(8);
    expect(choices[0]).toMatchObject({ key: '2026-12-22', label: '12/22(화)' });
    expect(choices[7]).toMatchObject({ key: '2026-12-29', label: '12/29(화)' });
  });

  it('counts the KST day at an instant where UTC is still yesterday', () => {
    const choices = toDateChoices(kst(12, 23, 0, 5));
    expect(choices[0]?.key).toBe('2026-12-23');
    expect(choices[7]?.key).toBe('2026-12-30');
  });
});

describe('toDefaultDraft', () => {
  it('starts at the next ten-minute step', () => {
    expect(toDefaultDraft(NOW)).toMatchObject({ dateKey: '2026-12-22', minute: 10 * 60 + 10, spot: null });
  });

  it('stays on the step when now is on it', () => {
    expect(toDefaultDraft(kst(12, 22, 10, 10)).minute).toBe(10 * 60 + 10);
  });

  it('rolls the date when the next step is after midnight', () => {
    expect(toDefaultDraft(kst(12, 22, 23, 55))).toMatchObject({ dateKey: '2026-12-23', minute: 0 });
  });
});

describe('toDepartAt', () => {
  it('builds the KST instant on the chosen date as a multiple of 600000 ms', () => {
    const departAt = toDepartAt(draft());
    expect(departAt).toBe(kst(12, 22, 11, 0));
    expect(departAt % 600_000).toBe(0);
  });

  it('reads the date in KST where UTC is still the day before', () => {
    expect(toDepartAt(draft({ dateKey: '2026-12-23', minute: 0 }))).toBe(Date.UTC(2026, 11, 22, 15, 0));
    expect(toDepartAt(draft({ dateKey: '2026-12-23', minute: 23 * 60 + 50 }))).toBe(kst(12, 23, 23, 50));
  });
});

describe('toDraftWithRoute', () => {
  it('drops a listed spot of the other campus and keeps typed text', () => {
    expect(toDraftWithRoute(draft(), 'nsc_to_hssc').spot).toBeNull();
    const typed = draft({ spot: { kind: 'custom', text: '편의점 앞' } });
    expect(toDraftWithRoute(typed, 'nsc_to_hssc').spot).toEqual({ kind: 'custom', text: '편의점 앞' });
  });

  it('is the same draft when the route does not change', () => {
    const d = draft();
    expect(toDraftWithRoute(d, 'hssc_to_nsc')).toBe(d);
  });
});

describe('spotsOfDeparture', () => {
  const spots = [
    { id: 'a', label: '정문', campus: 'hssc' as const },
    { id: 'b', label: '후문', campus: 'nsc' as const },
  ];

  it('lists the departure campus only', () => {
    expect(spotsOfDeparture(spots, 'hssc_to_nsc').map((s) => s.id)).toEqual(['a']);
    expect(spotsOfDeparture(spots, 'nsc_to_hssc').map((s) => s.id)).toEqual(['b']);
  });
});

describe('isNoteValid', () => {
  it('allows empty, 100 code points, and refuses 101 or a line break', () => {
    expect(isNoteValid('')).toBe(true);
    expect(isNoteValid('🚕'.repeat(100))).toBe(true);
    expect(isNoteValid('🚕'.repeat(101))).toBe(false);
    expect(isNoteValid('a\nb')).toBe(false);
    expect(isNoteValid(`  ${'a'.repeat(100)}  `)).toBe(true);
  });
});

describe('validateDraft', () => {
  it('sends a listed spot as place and no placeText', () => {
    const check = validateDraft(draft({ note: ' 짐 많아요 ' }), NOW);
    expect(check).toEqual({
      ok: true,
      request: {
        route: 'hssc_to_nsc',
        place: { id: 'gate', label: '정문' },
        departAt: kst(12, 22, 11, 0),
        note: '짐 많아요',
      },
    });
    expect(check.ok && 'placeText' in check.request).toBe(false);
  });

  it('sends typed text as placeText and no place, trimmed', () => {
    const check = validateDraft(draft({ spot: { kind: 'custom', text: '  편의점 앞  ' } }), NOW);
    expect(check.ok && check.request).toMatchObject({ placeText: '편의점 앞' });
    expect(check.ok && 'place' in check.request).toBe(false);
  });

  it.each([
    ['no spot', draft({ spot: null }), 'bad-place'],
    ['blank text', draft({ spot: { kind: 'custom', text: '   ' } }), 'bad-place'],
    ['41 code points', draft({ spot: { kind: 'custom', text: '가'.repeat(41) } }), 'bad-place'],
    ['a line break', draft({ spot: { kind: 'custom', text: 'a\nb' } }), 'bad-place'],
    ['a long note', draft({ note: 'a'.repeat(101) }), 'bad-note'],
    ['an unreachable date', draft({ dateKey: '2026-12-30' }), 'depart-too-far'],
    ['a past departure', draft({ minute: 9 * 60 }), 'depart-in-past'],
  ])('refuses %s', (_name, input, reason) => {
    expect(validateDraft(input, NOW)).toEqual({ ok: false, reason });
  });

  it('accepts 40 code points of text', () => {
    expect(validateDraft(draft({ spot: { kind: 'custom', text: '🚕'.repeat(40) } }), NOW).ok).toBe(true);
  });

  it.each([
    ['one ms before', -1, true],
    ['exactly at', 0, false],
    ['one ms after', 1, false],
  ])('at a clock %s the departure, accepts it: %s', (_name, offsetMs, ok) => {
    const departAt = kst(12, 22, 11, 0);
    const check = validateDraft(draft({ minute: 11 * 60 }), departAt + offsetMs);
    expect(check).toEqual(ok ? expect.objectContaining({ ok: true }) : { ok: false, reason: 'depart-in-past' });
  });

  it('accepts the last allowed minute', () => {
    expect(validateDraft(draft({ dateKey: '2026-12-29', minute: 23 * 60 + 50 }), NOW).ok).toBe(true);
  });
});
