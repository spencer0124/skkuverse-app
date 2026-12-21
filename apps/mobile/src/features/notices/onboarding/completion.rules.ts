export type OnboardingCompletionDecision =
  | 'finalize'
  | 'seed-declined'
  | 'abort-no-uid';

export function decideOnboardingCompletion({
  uid,
  notificationsAccepted,
}: {
  uid: string | null | undefined;
  notificationsAccepted: boolean | null;
}): OnboardingCompletionDecision {
  if (!uid) return 'abort-no-uid';
  return notificationsAccepted === true ? 'finalize' : 'seed-declined';
}
