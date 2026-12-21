import { useAuthStore } from '@skkuverse/shared';

export function useOnboardingLanding() {
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  return { showsExistingAccountLink: isAnonymous };
}
