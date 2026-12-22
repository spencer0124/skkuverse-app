import { useRef, useState } from 'react';
import { useAuthStore, useT } from '@skkuverse/shared';
import { signInErrorCode, signInErrorMessageKey, signInWithDeviceMigration } from '@/features/auth/auth.service';
import { showsTaxiSignIn } from './taxi.rules';

export function useTaxiGate() {
  const { t } = useT();
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const uid = useAuthStore((s) => s.uid);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function onSignIn() {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setSigningIn(true);
      setSignInError(null);
      await signInWithDeviceMigration('taxi');
    } catch (err) {
      const key = signInErrorMessageKey(signInErrorCode(err));
      if (key) setSignInError(t(key));
    } finally {
      inFlight.current = false;
      setSigningIn(false);
    }
  }

  return { uid, showsSignIn: showsTaxiSignIn({ isAnonymous, uid }), onSignIn, signingIn, signInError };
}
