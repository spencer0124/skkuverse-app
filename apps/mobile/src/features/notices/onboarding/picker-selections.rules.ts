import type { Campus } from '@skkuverse/shared';
import { DEPT_TAB_KEY } from '../notices.constants';
import { computeOnboardingPickerSeed } from '../picker.rules';
import type { NoticeTabsConfig } from '../notices.types';
import { SKIPPED_PRIMARY_DEPT_ID } from './onboarding.constants';
import { MAX_INTEREST_DEPTS } from './onboarding.rules';

export function assembleOnboardingPickerSelections(args: {
  campus: Campus;
  primaryDeptId: string | null;
  interestDeptIds: string[];
  tabsConfig: NoticeTabsConfig | undefined;
}): Record<string, string[]> {
  const { campus, primaryDeptId, interestDeptIds, tabsConfig } = args;

  const combined: string[] = [];
  const seen = new Set<string>();
  if (primaryDeptId === null) {
    combined.push(SKIPPED_PRIMARY_DEPT_ID);
  } else {
    combined.push(primaryDeptId);
    seen.add(primaryDeptId);
  }
  for (const id of interestDeptIds) {
    if (!seen.has(id)) {
      seen.add(id);
      combined.push(id);
    }
  }
  const deptTab = tabsConfig?.tabs.find((tab) => tab.key === DEPT_TAB_KEY);
  const maxPicks = deptTab?.picker?.maxSelection ?? combined.length;
  const seedDeptIds = combined.slice(0, maxPicks);

  const pickerSelections: Record<string, string[]> = { [DEPT_TAB_KEY]: seedDeptIds };

  for (const seedKey of ['library', 'dorm']) {
    const tab = tabsConfig?.tabs.find((t) => t.key === seedKey);
    if (tab) {
      const seed = computeOnboardingPickerSeed(tab, campus);
      if (seed.length > 0) {
        pickerSelections[seedKey] = seed;
      }
    }
  }

  return pickerSelections;
}

export function deptSelectionFromPickerSeed(seedDeptIds: readonly string[]): {
  primaryDeptId: string | null;
  interestDeptIds: string[];
} {
  const first = seedDeptIds.at(0);
  return {
    primaryDeptId: first === undefined || first === SKIPPED_PRIMARY_DEPT_ID ? null : first,
    interestDeptIds: seedDeptIds.slice(1, 1 + MAX_INTEREST_DEPTS),
  };
}
