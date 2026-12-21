import { useSettingsStore, withRetry, type Campus } from '@skkuverse/shared';
import {
  finalizeOnboardingAccepted,
  seedOnboardingPreferences,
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
    await withRetry(() =>
      seedOnboardingPreferences(uid, pickerSelections, { enabled: false, finalize: true }),
    );
  }
  useSettingsStore.getState().completeOnboarding({ campus, primaryDeptId, interestDeptIds });
}
