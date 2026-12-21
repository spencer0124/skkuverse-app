import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSettingsStore, useT } from '@skkuverse/shared';
import {
  classifyAndRestoreOnboarding,
  signInWithDeviceMigration,
  signInErrorCode,
  signInErrorMessageKey,
  signInFunnelDetail,
} from '@/features/auth/auth.service';
import { requestProfileSetupIfMissing } from '@/features/profile/profile.service';
import { logIntroStep, logScreenView } from '@/platform/analytics';
import { INTRO_PAGE_KEYS } from './intro.constants';

const LOGIN_INDEX = INTRO_PAGE_KEYS.length - 1;

export function useIntro(onExit: () => void) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const signInInFlight = useRef(false);

  const pageKey = INTRO_PAGE_KEYS[index] ?? INTRO_PAGE_KEYS[0]!;

  useEffect(() => {
    const key = INTRO_PAGE_KEYS[index];
    if (!key) return;
    logScreenView(`intro_${key}`);
    logIntroStep({ step: key, action: 'enter' });
  }, [index]);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(INTRO_PAGE_KEYS.length - 1, next));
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

  const exit = useCallback(() => {
    useSettingsStore.getState().markSeen('intro');
    onExit();
  }, [onExit]);

  const handleSkip = useCallback(() => {
    logIntroStep({ step: 'login', action: 'skip' });
    exit();
  }, [exit]);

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
      exit();
    } catch (err) {
      const code = signInErrorCode(err);
      logIntroStep({ step: 'login', action: 'signin_error', detail: signInFunnelDetail(code) });
      const key = signInErrorMessageKey(code);
      if (key) setSignInError(t(key));
    } finally {
      signInInFlight.current = false;
      setSigningIn(false);
    }
  }, [exit, t]);

  const onLoginPage = index === LOGIN_INDEX;

  return {
    width,
    scrollRef,
    index,
    pageCount: INTRO_PAGE_KEYS.length,
    signingIn,
    signInError,
    onLoginPage,
    handleMomentumEnd,
    handleAdvance,
    handleSkip,
    handleSignIn,
  };
}
