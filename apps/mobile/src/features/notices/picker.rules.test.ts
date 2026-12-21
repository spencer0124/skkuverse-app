import { describe, it, expect } from 'vitest';
import {
  computeOnboardingPickerSeed,
  resolvePickerSelection,
  resolveTabSelection,
} from './picker.rules';
import type { NoticeTab } from './notices.types';

function pickerTab(
  key: string,
  sources: { id: string; campus: string | null }[],
  defaultIds: string[],
  campusDefaultIds: { hssc: string[]; nsc: string[] },
  maxSelection = 5,
): NoticeTab {
  return {
    key,
    label: key,
    tabMode: 'picker',
    picker: {
      sources: sources.map((s) => ({
        id: s.id,
        name: s.id,
        campus: s.campus,
        college: null,
        noticeAvailable: true,
        excludeReason: null,
        excludeReasonText: null,
      })),
      maxSelection,
      defaultIds,
      campusDefaultIds,
    },
  };
}

describe('computeOnboardingPickerSeed', () => {
  const libraryTab = pickerTab(
    'library',
    [
      { id: 'lib-hssc', campus: 'hssc' },
      { id: 'lib-nsc', campus: 'nsc' },
      { id: 'lib-all', campus: null },
    ],
    ['lib-all'],
    { hssc: ['lib-hssc'], nsc: ['lib-nsc'] },
    3,
  );

  const dormTab = pickerTab(
    'dorm',
    [
      { id: 'dorm-hssc', campus: 'hssc' },
      { id: 'dorm-nsc', campus: 'nsc' },
    ],
    [],
    { hssc: ['dorm-hssc'], nsc: ['dorm-nsc'] },
    2,
  );

  const deptTab = pickerTab(
    'dept',
    [{ id: 'cs', campus: 'nsc' }],
    [],
    { hssc: [], nsc: [] },
    5,
  );

  const generalTab = pickerTab(
    'general',
    [{ id: 'health', campus: null }],
    [],
    { hssc: [], nsc: [] },
    5,
  );

  it('library hssc → common + hssc-specific in common-first order', () => {
    expect(computeOnboardingPickerSeed(libraryTab, 'hssc')).toEqual([
      'lib-all',
      'lib-hssc',
    ]);
  });

  it('library nsc → common + nsc-specific', () => {
    expect(computeOnboardingPickerSeed(libraryTab, 'nsc')).toEqual([
      'lib-all',
      'lib-nsc',
    ]);
  });

  it('dorm hssc → only campus-specific (no common)', () => {
    expect(computeOnboardingPickerSeed(dormTab, 'hssc')).toEqual(['dorm-hssc']);
  });

  it('dorm nsc → only campus-specific', () => {
    expect(computeOnboardingPickerSeed(dormTab, 'nsc')).toEqual(['dorm-nsc']);
  });

  it('dept tab with no defaults → empty seed regardless of campus', () => {
    expect(computeOnboardingPickerSeed(deptTab, 'hssc')).toEqual([]);
    expect(computeOnboardingPickerSeed(deptTab, 'nsc')).toEqual([]);
  });

  it('general tab with no defaults → empty seed', () => {
    expect(computeOnboardingPickerSeed(generalTab, 'hssc')).toEqual([]);
  });

  it('fixed tab → always empty (defensive)', () => {
    const fixed: NoticeTab = {
      key: 'academic',
      label: '학사',
      tabMode: 'fixed',
      fixed: { sourceId: 'x', name: 'X', campus: 'both' },
    };
    expect(computeOnboardingPickerSeed(fixed, 'hssc')).toEqual([]);
  });

  it('caps at maxSelection when union exceeds it', () => {
    const tab = pickerTab(
      'crowded',
      [
        { id: 'a', campus: null },
        { id: 'b', campus: null },
        { id: 'c', campus: 'hssc' },
        { id: 'd', campus: 'hssc' },
      ],
      ['a', 'b'],
      { hssc: ['c', 'd'], nsc: [] },
      3,
    );
    expect(computeOnboardingPickerSeed(tab, 'hssc')).toEqual(['a', 'b', 'c']);
  });

  it('dedupes when common overlaps with campus-specific', () => {
    const tab = pickerTab(
      'overlap',
      [
        { id: 'shared', campus: null },
        { id: 'extra', campus: 'hssc' },
      ],
      ['shared'],
      { hssc: ['shared', 'extra'], nsc: [] },
      5,
    );
    expect(computeOnboardingPickerSeed(tab, 'hssc')).toEqual([
      'shared',
      'extra',
    ]);
  });

  it('filters ids not present in sources (defensive against stale config)', () => {
    const tab = pickerTab(
      'stale',
      [{ id: 'real', campus: null }],
      ['real', 'ghost'],
      { hssc: ['ghost'], nsc: [] },
      5,
    );
    expect(computeOnboardingPickerSeed(tab, 'hssc')).toEqual(['real']);
  });
});

describe('resolvePickerSelection (post-rename)', () => {
  const tab = pickerTab(
    'library',
    [
      { id: 'lib-all', campus: null },
      { id: 'lib-hssc', campus: 'hssc' },
    ],
    ['lib-all'],
    { hssc: ['lib-hssc'], nsc: [] },
    3,
  );

  it('returns stored when valid', () => {
    expect(resolvePickerSelection(tab, ['lib-hssc']).ids).toEqual(['lib-hssc']);
  });

  it('falls back to defaultIds (common only — does NOT merge campus)', () => {
    expect(resolvePickerSelection(tab, undefined).ids).toEqual(['lib-all']);
  });

  it('falls back to first source when defaults empty', () => {
    const empty = pickerTab(
      'empty-defaults',
      [{ id: 'first', campus: null }],
      [],
      { hssc: [], nsc: [] },
      3,
    );
    expect(resolvePickerSelection(empty, undefined).ids).toEqual(['first']);
  });
});

describe('resolvePickerSelection — the sources[0] fallback', () => {
  const deptTab = pickerTab(
    'dept',
    [
      { id: 'arch', campus: 'nsc' },
      { id: 'cs', campus: 'nsc' },
      { id: 'biz-undergrad', campus: 'hssc' },
    ],
    [],
    { hssc: [], nsc: [] },
  );

  const generalTab = pickerTab(
    'general',
    [
      { id: 'health', campus: null },
      { id: 'lib-all', campus: null },
    ],
    [],
    { hssc: [], nsc: [] },
  );

  it('falls back to sources[0] for a first-time user (stored undefined)', () => {
    expect(resolvePickerSelection(deptTab, undefined).ids).toEqual(['arch']);
    expect(resolvePickerSelection(generalTab, undefined).ids).toEqual(['health']);
  });

  it("falls back when stored is only the '' primary-skip sentinel", () => {
    expect(resolvePickerSelection(deptTab, ['']).ids).toEqual(['arch']);
  });

  it('drops the sentinel but keeps real interest ids', () => {
    expect(resolvePickerSelection(deptTab, ['', 'cs']).ids).toEqual(['cs']);
  });

  it('falls back when every stored id has been retired server-side', () => {
    expect(resolvePickerSelection(deptTab, ['retired-dept']).ids).toEqual(['arch']);
  });

  it('falls back on an empty stored array', () => {
    expect(resolvePickerSelection(deptTab, []).ids).toEqual(['arch']);
  });

  it('names rung 3 only when the first source was taken', () => {
    const libraryTab = pickerTab(
      'library',
      [{ id: 'lib-all', campus: null }],
      ['lib-all'],
      { hssc: [], nsc: [] },
    );

    expect(resolvePickerSelection(deptTab, ['cs']).rung).toBe('stored');
    expect(resolvePickerSelection(libraryTab, undefined).rung).toBe('defaults');
    expect(resolvePickerSelection(deptTab, ['']).rung).toBe('first-source');
    expect(resolvePickerSelection(deptTab, undefined).rung).toBe('first-source');
  });

  it('names no rung when there are no sources to fall back to', () => {
    const empty = pickerTab('dept', [], [], { hssc: [], nsc: [] });
    expect(resolvePickerSelection(empty, undefined)).toEqual({ ids: [], rung: 'none' });
  });
});

describe('resolveTabSelection', () => {
  const deptTab = pickerTab(
    'dept',
    [
      { id: 'arch', campus: 'nsc' },
      { id: 'cs', campus: 'nsc' },
    ],
    [],
    { hssc: [], nsc: [] },
  );
  const fixedTab: NoticeTab = {
    key: 'academic',
    label: 'Academic',
    tabMode: 'fixed',
    fixed: { sourceId: 'academic-board', name: 'Academic', campus: 'both' },
  };

  it("reads the picker tab's own stored entry, never another tab's", () => {
    expect(resolveTabSelection(deptTab, { dept: ['cs'], library: ['lib-all'] })).toEqual({
      ids: ['cs'],
      rung: 'stored',
    });
  });

  it('carries the picker rung, so a first-source fallback stays visible', () => {
    expect(resolveTabSelection(deptTab, { library: ['lib-all'] })).toEqual({
      ids: ['arch'],
      rung: 'first-source',
    });
  });

  it("a fixed tab's scope is its one board", () => {
    expect(resolveTabSelection(fixedTab, { academic: ['ignored'] })).toEqual({
      ids: ['academic-board'],
      rung: 'fixed',
    });
  });

  it('a tab whose mode has no config for it has no scope', () => {
    const pickerWithoutConfig: NoticeTab = { key: 'dept', label: 'Dept', tabMode: 'picker' };
    const fixedWithoutConfig: NoticeTab = { key: 'academic', label: 'Academic', tabMode: 'fixed' };
    expect(resolveTabSelection(pickerWithoutConfig, {})).toEqual({ ids: [], rung: 'none' });
    expect(resolveTabSelection(fixedWithoutConfig, {})).toEqual({ ids: [], rung: 'none' });
  });
});
