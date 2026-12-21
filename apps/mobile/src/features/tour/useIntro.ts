import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useT } from '@skkuverse/shared';
import {
  classifyAndRestoreOnboarding,
  signInWithDeviceMigration,
  signInErrorCode,
  signInErrorMessageKey,
  type GoogleSignInErrorCode,
} from '@/features/auth/auth.service';
import { requestProfileSetupIfMissing } from '@/features/profile/profile.service';
import { logIntroStep, logScreenView } from '@/platform/analytics';
import type { IntroStepKey } from '@/platform/analytics.types';

const PAGE_KEYS: IntroStepKey[] = ['shuttle', 'map', 'notices', 'login'];

const LOGIN_INDEX = PAGE_KEYS.length - 1;

const INTRO_ERROR_DETAIL: Partial<Record<GoogleSignInErrorCode, string>> = {
  DOMAIN_NOT_ALLOWED: 'domain_not_allowed',
  CANCELLED: 'cancelled',
  PLAY_SERVICES_UNAVAILABLE: 'play_services',
};

export function useIntro(onDone: () => void) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const signInInFlight = useRef(false);

  const pageKey = PAGE_KEYS[index] ?? PAGE_KEYS[0]!;

  useEffect(() => {
    const key = PAGE_KEYS[index];
    if (!key) return;
    logScreenView(`intro_${key}`);
    logIntroStep({ step: key, action: 'enter' });
  }, [index]);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(PAGE_KEYS.length - 1, next));
      scrollRef.current?.scrollTo({ x: clamped * width, animated: true });
      setIndex(clamped);
    },
    [width],
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index === 0) return false;
      goTo(index - 1);
      return true;
    });
    return () => sub.remove();
  }, [index, goTo]);

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) return;
      setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
    },
    [width],
  );

  const handleAdvance = useCallback(() => {
    logIntroStep({ step: pageKey, action: 'advance' });
    goTo(index + 1);
  }, [goTo, index, pageKey]);

  const handleSkip = useCallback(() => {
    logIntroStep({ step: 'login', action: 'skip' });
    onDone();
  }, [onDone]);

  const handleSignIn = useCallback(async () => {
    if (signInInFlight.current) return;
    signInInFlight.current = true;
    try {
      setSigningIn(true);
      setSignInError(null);
      logIntroStep({ step: 'login', action: 'signin_attempt' });
      const user = await signInWithDeviceMigration('intro');
      logIntroStep({ step: 'login', action: 'signin_success' });
      await classifyAndRestoreOnboarding(user.uid, 'intro');
      requestProfileSetupIfMissing(user.uid);
      onDone();
    } catch (err) {
      const code = signInErrorCode(err);
      logIntroStep({ step: 'login', action: 'signin_error', detail: INTRO_ERROR_DETAIL[code] ?? code });
      const key = signInErrorMessageKey(code);
      if (key) setSignInError(t(key));
    } finally {
      signInInFlight.current = false;
      setSigningIn(false);
    }
  }, [onDone, t]);

  const onLoginPage = index === LOGIN_INDEX;

  return {
    width,
    scrollRef,
    index,
    pageCount: PAGE_KEYS.length,
    signingIn,
    signInError,
    onLoginPage,
    handleMomentumEnd,
    handleAdvance,
    handleSkip,
    handleSignIn,
  };
}
