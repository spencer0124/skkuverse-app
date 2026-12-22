import { describe, expect, it } from 'vitest';
import {
  TIME_SLOTS,
  formatMinute,
  isNoteValid,
  spotsOfDeparture,
  toDateChoices,
  toDefaultDraft,
  toDepartRange,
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
    fromMinute: 11 * 60,
    toMinute: 11 * 60 + 30,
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
  it('starts at the next ten-minute step and spans 30 minutes', () => {
    expect(toDefaultDraft(NOW)).toMatchObject({ dateKey: '2026-12-22', fromMinute: 10 * 60 + 10, toMinute: 10 * 60 + 40, spot: null });
  });

  it('stays on the step when now is on it', () => {
    expect(toDefaultDraft(kst(12, 22, 10, 10)).fromMinute).toBe(10 * 60 + 10);
  });

  it('rolls the date when the next step is after midnight', () => {
    expect(toDefaultDraft(kst(12, 22, 23, 55))).toMatchObject({ dateKey: '2026-12-23', fromMinute: 0, toMinute: 30 });
  });
});

describe('toDepartRange', () => {
  it('builds both times as multiples of 600000 ms', () => {
    const { departFrom, departTo } = toDepartRange(draft());
    expect(departFrom % 600_000).toBe(0);
    expect(departTo % 600_000).toBe(0);
    expect(departTo - departFrom).toBe(30 * 60_000);
  });

  it('lets a single instant stand', () => {
    const { departFrom, departTo } = toDepartRange(draft({ fromMinute: 600, toMinute: 600 }));
    expect(departFrom).toBe(departTo);
  });

  it('puts an earlier end time on the next day', () => {
    const { departFrom, departTo } = toDepartRange(draft({ fromMinute: 23 * 60 + 30, toMinute: 20 }));
    expect(departFrom).toBe(kst(12, 22, 23, 30));
    expect(departTo).toBe(kst(12, 23, 0, 20));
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
        departFrom: kst(12, 22, 11, 0),
        departTo: kst(12, 22, 11, 30),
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
    ['an ended range', draft({ fromMinute: 9 * 60, toMinute: 10 * 60 }), 'depart-in-past'],
  ])('refuses %s', (_name, input, reason) => {
    expect(validateDraft(input, NOW)).toEqual({ ok: false, reason });
  });

  it('accepts 40 code points of text and a range that began in the past', () => {
    expect(validateDraft(draft({ spot: { kind: 'custom', text: '🚕'.repeat(40) } }), NOW).ok).toBe(true);
    expect(validateDraft(draft({ fromMinute: 9 * 60, toMinute: 11 * 60 }), NOW).ok).toBe(true);
  });

  it('refuses an end that equals now and accepts one step after', () => {
    const at = kst(12, 22, 11, 0);
    const d = draft({ fromMinute: 10 * 60, toMinute: 11 * 60 });
    expect(validateDraft(d, at)).toEqual({ ok: false, reason: 'depart-in-past' });
    expect(validateDraft(d, at - 1).ok).toBe(true);
  });

  it('accepts the last allowed minute and an end past that date', () => {
    const last = draft({ dateKey: '2026-12-29', fromMinute: 23 * 60 + 50, toMinute: 30 });
    expect(validateDraft(last, NOW).ok).toBe(true);
  });
});
