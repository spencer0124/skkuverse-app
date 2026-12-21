import type { Campus } from '@skkuverse/shared';
import type { TabSource } from '../notices.types';
import { ANY_CAMPUS, ONBOARDING_STEP } from './onboarding.constants';
import type { OnboardingAction, OnboardingState, OnboardingStep } from './onboarding.types';

export const MAX_INTEREST_DEPTS = 4;

export function isOnCampus(source: Pick<TabSource, 'campus'>, campus: Campus): boolean {
  return source.campus == null || source.campus === ANY_CAMPUS || source.campus === campus;
}

export const initialState: OnboardingState = {
  step: ONBOARDING_STEP.campus,
  campus: null,
  primaryDeptId: null,
  interestDeptIds: [],
  userName: null,
  notificationChoice: 'unanswered',
  seededPickerSelections: null,
  skipLogin: false,
};

export function reducer(state: OnboardingState, action: OnboardingAction): OnboardingState {
  switch (action.type) {
    case 'SET_CAMPUS':
      return { ...state, campus: action.campus };

    case 'SET_PRIMARY_DEPT':
      return {
        ...state,
        primaryDeptId: action.deptId,
        interestDeptIds: state.interestDeptIds.filter((id) => id !== action.deptId),
        seededPickerSelections: null,
      };

    case 'SKIP_PRIMARY_DEPT':
      return { ...state, primaryDeptId: null, seededPickerSelections: null };

    case 'TOGGLE_INTEREST_DEPT': {
      const exists = state.interestDeptIds.includes(action.deptId);
      if (exists) {
        return {
          ...state,
          interestDeptIds: state.interestDeptIds.filter((id) => id !== action.deptId),
          seededPickerSelections: null,
        };
      }
      if (state.interestDeptIds.length >= MAX_INTEREST_DEPTS) return state;
      return {
        ...state,
        interestDeptIds: [...state.interestDeptIds, action.deptId],
        seededPickerSelections: null,
      };
    }

    case 'CLEAR_INTEREST_DEPTS':
      return { ...state, interestDeptIds: [], seededPickerSelections: null };

    case 'SET_USER':
      return { ...state, userName: action.name };

    case 'ACCEPT_NOTIFICATIONS':
      return {
        ...state,
        notificationChoice: 'accepted',
        seededPickerSelections: action.pickerSelections,
      };

    case 'DECLINE_NOTIFICATIONS':
      return { ...state, notificationChoice: 'declined', step: ONBOARDING_STEP.completion };

    case 'NEXT':
      if (state.step >= ONBOARDING_STEP.completion) return state;
      if (state.step === ONBOARDING_STEP.interestDept && state.skipLogin) {
        return { ...state, step: ONBOARDING_STEP.notification };
      }
      return { ...state, step: (state.step + 1) as OnboardingStep };

    case 'PREV':
      if (state.step <= ONBOARDING_STEP.campus) return state;
      if (state.step === ONBOARDING_STEP.completion && state.notificationChoice === 'declined') {
        return { ...state, step: ONBOARDING_STEP.notification };
      }
      if (state.step === ONBOARDING_STEP.notification && state.skipLogin) {
        return { ...state, step: ONBOARDING_STEP.interestDept };
      }
      return { ...state, step: (state.step - 1) as OnboardingStep };

    default:
      return state;
  }
}
