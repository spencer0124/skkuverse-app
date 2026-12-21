import { useCallback, useRef, useState, type Dispatch } from 'react';
import { useT } from '@skkuverse/shared';
import {
  signInErrorCode,
  signInErrorMessageKey,
  type GoogleSignInErrorCode,
  signInWithDeviceMigration,
} from '@/features/auth/auth.service';
import { logOnboardingStep } from '@/platform/analytics';
import type { OnboardingAction } from '../onboarding.types';

type SignInErrorFunnelDetail = 'domain_not_allowed' | 'cancelled';

const ONBOARDING_ERROR_DETAIL: Partial<Record<GoogleSignInErrorCode, SignInErrorFunnelDetail>> = {
  DOMAIN_NOT_ALLOWED: 'domain_not_allowed',
  CANCELLED: 'cancelled',
};

export function useWizardSignIn(dispatch: Dispatch<OnboardingAction>) {
  const { t } = useT();
  const [loginLoading, setLoginLoading] = useState(false);
  const signInInFlight = useRef(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleSignIn = useCallback(async () => {
    if (signInInFlight.current) return;
    signInInFlight.current = true;
    try {
      setLoginLoading(true);
      setLoginError(null);
      logOnboardingStep({ step: 'login', action: 'signin_attempt' });
      const user = await signInWithDeviceMigration('onboarding');
      logOnboardingStep({ step: 'login', action: 'signin_success' });
      dispatch({ type: 'SET_USER', name: user.displayName ?? '' });
      dispatch({ type: 'NEXT' });
    } catch (err) {
      const code = signInErrorCode(err);
      logOnboardingStep({
        step: 'login',
        action: 'signin_error',
        detail: ONBOARDING_ERROR_DETAIL[code] ?? code,
      });
      const key = signInErrorMessageKey(code);
      if (code === 'DOMAIN_NOT_ALLOWED') setLoginError(t('onboarding.oauthErrorTitle'));
      else if (key) setLoginError(t(key));
    } finally {
      signInInFlight.current = false;
      setLoginLoading(false);
    }
  }, [t, dispatch]);

  return { loginLoading, loginError, handleSignIn };
}
