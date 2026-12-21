import { useAuthStore, useSettingsStore } from '@skkuverse/shared';

export function useNoticesAccessory(): boolean {
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted);
  return !isAnonymous && onboardingCompleted;
}
