import { describe, expect, it } from 'vitest';
import { SKIPPED_PRIMARY_DEPT_ID } from '@skkuverse/shared';
import type { NoticeTab, NoticeTabsConfig } from '../notices.types';
import { assembleOnboardingPickerSelections } from './picker-selections.rules';

function pickerTab(
  key: string,
  sourceIds: string[],
  campusDefaultIds: { hssc: string[]; nsc: string[] },
  maxSelection: number,
): NoticeTab {
  return {
    key,
    label: key,
    tabMode: 'picker',
    picker: {
      sources: sourceIds.map((id) => ({
        id,
        name: id,
        campus: null,
        college: null,
        noticeAvailable: true,
        excludeReason: null,
        excludeReasonText: null,
      })),
      maxSelection,
      defaultIds: [],
      campusDefaultIds,
    },
  };
}

const tabsConfig: NoticeTabsConfig = {
  schemaVersion: 1,
  tabs: [
    pickerTab('dept', ['cs', 'ee', 'me'], { hssc: [], nsc: [] }, 2),
    pickerTab('library', ['lib-hssc', 'lib-nsc'], { hssc: ['lib-hssc'], nsc: ['lib-nsc'] }, 3),
    pickerTab('dorm', ['dorm-hssc', 'dorm-nsc'], { hssc: ['dorm-hssc'], nsc: ['dorm-nsc'] }, 3),
  ],
};

const inputs = {
  campus: 'hssc' as const,
  primaryDeptId: 'cs',
  interestDeptIds: ['ee'],
  tabsConfig,
};

describe('assembleOnboardingPickerSelections', () => {
  it('seeds the library and dorm boards of the campus it is given', () => {
    expect(assembleOnboardingPickerSelections(inputs)).toMatchObject({
      library: ['lib-hssc'],
      dorm: ['dorm-hssc'],
    });
    expect(assembleOnboardingPickerSelections({ ...inputs, campus: 'nsc' })).toMatchObject({
      library: ['lib-nsc'],
      dorm: ['dorm-nsc'],
    });
  });

  it('puts the primary department first and keeps the interests behind it', () => {
    expect(assembleOnboardingPickerSelections(inputs).dept).toEqual(['cs', 'ee']);
  });

  it('marks a skipped primary department and trims to the picker cap', () => {
    const skipped = assembleOnboardingPickerSelections({
      ...inputs,
      primaryDeptId: null,
      interestDeptIds: ['ee', 'me'],
    });
    expect(skipped.dept).toEqual([SKIPPED_PRIMARY_DEPT_ID, 'ee']);
  });

  it('lists a department once when the interests repeat the primary', () => {
    expect(
      assembleOnboardingPickerSelections({ ...inputs, interestDeptIds: ['cs', 'ee'] }).dept,
    ).toEqual(['cs', 'ee']);
  });
});
