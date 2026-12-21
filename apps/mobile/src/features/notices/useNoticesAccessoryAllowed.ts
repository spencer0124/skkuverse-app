import { createContext, use } from 'react';
import { GLASS_AVAILABLE } from '@skkuverse/sds';
import { useAuthStore, useSettingsStore } from '@skkuverse/shared';

export function useNoticesAccessoryAllowed(): boolean {
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted);
  return !isAnonymous && onboardingCompleted;
}

export const NoticesAccessoryShownContext = createContext(GLASS_AVAILABLE);

export function useIsNoticesAccessoryShown(): boolean {
  return use(NoticesAccessoryShownContext);
}
