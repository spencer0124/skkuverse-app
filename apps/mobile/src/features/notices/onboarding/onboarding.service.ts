import { useSettingsStore, withRetry, type Campus } from '@skkuverse/shared';
import {
  finalizeOnboardingAccepted,
  seedOnboardingDeclined,
} from '@/features/notifications/notifications.service';
import type { OnboardingCompletionDecision } from './completion.rules';

interface CommitOnboardingInputs {
  uid: string;
  decision: Exclude<OnboardingCompletionDecision, 'abort-no-uid'>;
  pickerSelections: Record<string, string[]>;
  campus: Campus;
  primaryDeptId: string | null;
  interestDeptIds: string[];
}

export async function commitOnboarding({
  uid,
  decision,
  pickerSelections,
  campus,
  primaryDeptId,
  interestDeptIds,
}: CommitOnboardingInputs): Promise<void> {
  if (decision === 'finalize') {
    await withRetry(() => finalizeOnboardingAccepted(uid, pickerSelections));
  } else {
    await withRetry(() => seedOnboardingDeclined(uid, pickerSelections));
  }
  useSettingsStore.getState().completeOnboarding({ campus, primaryDeptId, interestDeptIds });
}
