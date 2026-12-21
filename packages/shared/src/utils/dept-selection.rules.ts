export const SKIPPED_PRIMARY_DEPT_ID = '';

export const MAX_INTEREST_DEPTS = 4;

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
