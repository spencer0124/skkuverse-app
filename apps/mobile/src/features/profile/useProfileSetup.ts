import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Alert, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { KeyboardController } from 'react-native-keyboard-controller';
import {
  useAuthStore,
  useSettingsStore,
  useT,
  withRetry,
} from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { requireSession } from '@/features/auth/auth.service';
import {
  answersOf,
  campusChosenInOnboarding,
  initialSetup,
  missingSteps,
  setupReducer,
  type ProfileStep,
  type SetupAction,
  type UserProfile,
} from './profile.rules';
import { getProfileFresh, saveProfile } from './profile.repository';

type Loaded = { profile: UserProfile | null; steps: ProfileStep[] };

const SAVE_TIMEOUT_MS = 12_000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(id);
        resolve(v);
      },
      (e) => {
        clearTimeout(id);
        reject(e);
      },
    );
  });
}

function usePreloadKeyboardBeforeAutofocus() {
  useEffect(() => {
    KeyboardController.preload();
  }, []);
}

export function useProfileSetup(requireNickname: boolean) {
  const router = useRouter();
  const uid = useAuthStore((s) => s.uid);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  usePreloadKeyboardBeforeAutofocus();

  useEffect(() => {
    if (!uid) {
      router.back();
      return;
    }
    let live = true;
    getProfileFresh(uid)
      .then((profile) => live && setLoaded({ profile, steps: missingSteps(profile, { requireNickname }) }))
      .catch((err) => {
        logHandledError('profile/setup-read', err);
        if (live) router.back();
      });
    return () => {
      live = false;
    };
  }, [uid, requireNickname, router]);

  return { uid, loaded };
}

export function useSetupFlow({ uid, profile, steps }: { uid: string; profile: UserProfile | null; steps: ProfileStep[] }) {
  const router = useRouter();
  const { t } = useT();
  const [s, dispatch] = useReducer(setupReducer, undefined, () =>
    initialSetup(steps, {
      nickname: profile?.nickname ?? null,
      prefill: campusChosenInOnboarding(useSettingsStore.getState()),
    }),
  );
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  const isFirst = s.current === s.steps[0];
  const isLast = s.current === s.steps[s.steps.length - 1];

  const save = async (answers: Partial<UserProfile>) => {
    if (saveLock.current) return;
    const session = requireSession();
    if ('reason' in session) {
      Alert.alert(t(session.messageKey));
      return;
    }
    if (session.uid !== uid) {
      router.back();
      return;
    }
    saveLock.current = true;
    setSaving(true);
    try {
      // A write only resolves when the server answers, never offline, and a spinner must not trap the player.
      await withTimeout(withRetry(() => saveProfile(uid, answers)), SAVE_TIMEOUT_MS);
      router.back();
    } catch (err) {
      logHandledError('profile/save', err);
      Alert.alert(t('profile.saveError'));
      saveLock.current = false;
      setSaving(false);
    }
  };

  const nothingToAsk = steps.length === 0;
  useEffect(() => {
    if (nothingToAsk) router.back();
  }, [nothingToAsk, router]);

  const advance = (action: SetupAction) => {
    if (saveLock.current) return;
    const nextState = setupReducer(s, action);
    if (nextState.current === 'done' && nextState !== s) void save(answersOf(nextState));
    else dispatch(action);
  };

  const back = useCallback(() => {
    if (saveLock.current) return true;
    if (isFirst) router.back();
    else dispatch({ type: 'PREV' });
    return true;
  }, [isFirst, router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  }, [back]);

  const next = () => advance({ type: 'NEXT' });

  return { s, dispatch, saving, isLast, back, next };
}
