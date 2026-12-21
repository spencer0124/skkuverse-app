import type { Campus } from '@skkuverse/shared';

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface OnboardingState {
  step: OnboardingStep;
  campus: Campus | null;
  primaryDeptId: string | null;
  interestDeptIds: string[];
  userName: string | null;
  notificationsAccepted: boolean | null;
  seededPickerSelections: Record<string, string[]> | null;
  skipLogin: boolean;
}

export type OnboardingAction =
  | { type: 'SET_CAMPUS'; campus: Campus }
  | { type: 'SET_PRIMARY_DEPT'; deptId: string }
  | { type: 'SKIP_PRIMARY_DEPT' }
  | { type: 'TOGGLE_INTEREST_DEPT'; deptId: string }
  | { type: 'CLEAR_INTEREST_DEPTS' }
  | { type: 'SET_USER'; name: string }
  | { type: 'ACCEPT_NOTIFICATIONS'; pickerSelections: Record<string, string[]> }
  | { type: 'DECLINE_NOTIFICATIONS' }
  | { type: 'NEXT' }
  | { type: 'PREV' };
