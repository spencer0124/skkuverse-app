import type { OnboardingStepKey } from '@/platform/analytics.types';

export const UNSUPPORTED_DEPT_SURVEY_URL = 'https://forms.gle/2ivj12dpZ7SRKZN9A';

export const SKIPPED_PRIMARY_DEPT_ID = '';

export const ANY_CAMPUS = 'both';

export const ONBOARDING_STEP = {
  campus: 1,
  primaryDept: 2,
  interestDept: 3,
  login: 4,
  notification: 5,
  noticeCategories: 6,
  completion: 7,
} as const;

export const STEP_KEYS: Record<number, OnboardingStepKey> = {
  [ONBOARDING_STEP.campus]: 'campus',
  [ONBOARDING_STEP.primaryDept]: 'primary_dept',
  [ONBOARDING_STEP.interestDept]: 'interest_dept',
  [ONBOARDING_STEP.login]: 'login',
  [ONBOARDING_STEP.notification]: 'notification',
  [ONBOARDING_STEP.noticeCategories]: 'notice_categories',
  [ONBOARDING_STEP.completion]: 'completion',
};
