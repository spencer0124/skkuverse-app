import type { NotificationChoice } from './onboarding.types';

export type OnboardingCompletionDecision =
  | 'finalize'
  | 'seed-declined'
  | 'abort-no-uid';

export function decideOnboardingCompletion({
  uid,
  notificationChoice,
}: {
  uid: string | null | undefined;
  notificationChoice: NotificationChoice;
}): OnboardingCompletionDecision {
  if (!uid) return 'abort-no-uid';
  return notificationChoice === 'accepted' ? 'finalize' : 'seed-declined';
}
