import { useEffect, useEffectEvent, useReducer, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import {
  SdsSpacing,
  useAuthStore,
  useLaunchStore,
  useSettingsStore,
  useT,
} from '@skkuverse/shared';
import { useAppInit } from '@/bootstrap/useAppInit';
import { useOTAUpdate } from '@/bootstrap/useOTAUpdate';
import { anonymousSession } from '@/features/auth/auth.service';
import { isFirstLaunch, track } from '@/platform/analytics';
import { readNowOutsideRender } from '@/platform/clock';
import { openExternalUrl } from '@/platform/handoff';
import { reload, stageUpdate } from '@/platform/ota';
import { OTA_SESSION_START, OTA_TIMEOUT_MS, stepOtaSession, type OtaEvent } from '@/platform/ota.rules';
import { hideNativeSplash } from '@/platform/splash';
import { cachedUpdateUrl, launchForceUpdateCheck } from './app-config.client';
import { reportAppReady } from './app-ready.service';
import { launchGates } from './launch-gates.service';
import { createOtaDecision } from './ota-decision.rules';
import { LAUNCH_START, splashLifts, stepLaunch, waitsForSplashLogo } from './launch-splash.rules';
import { IntroScreen } from '@/features/tour/IntroScreen';
import { SKKUverseSplash } from './SKKUverseSplash';
import { useLaunchStuck } from './useLaunchStuck';
import { ScreenViewTracker } from './ScreenViewTracker';
import { ForceUpdateScreen } from './ForceUpdateScreen';
import { ResultSection, Txt, createThemedStyles } from '@skkuverse/sds';

type IntroState = 'undecided' | 'showing' | 'done';

export function InitGate({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const [otaDecision] = useState(createOtaDecision);
  const { isReady, error } = useAppInit(otaDecision.decided);
  const { t } = useT();
  const ota = useOTAUpdate();

  const [screen, dispatch] = useReducer(stepLaunch, LAUNCH_START);
  const { phase, splashUp: showSplash } = screen;
  if (phase === 'init' && error) dispatch({ kind: 'initFailed' });
  useEffect(() => {
    if (phase === 'ota') return;
    otaDecision.decide();
    launchGates.end('ota_check');
  }, [phase, otaDecision]);
  useEffect(() => {
    if (isReady) launchGates.end('init');
  }, [isReady]);
  useLaunchStuck(phase, showSplash);
  const waitsForLogo = waitsForSplashLogo(phase, showSplash, Platform.OS === 'android');
  useEffect(() => {
    if (!waitsForLogo) hideNativeSplash();
  }, [waitsForLogo, showSplash]);
  const bootCheckMs = useRef<number | null>(null);
  useEffect(() => {
    useLaunchStore.getState().setSplashUp(showSplash);
    if (showSplash) return;
    const appReady = reportAppReady({
      now: Date.now(),
      bootCheckMs: bootCheckMs.current,
      gates: launchGates.spans(),
      signedIn: getAuth().currentUser !== null,
      anonFailure: anonymousSession.lastFailure(),
      firstLaunch: isFirstLaunch(),
    });
    if (appReady) track('app_ready', appReady);
  }, [showSplash]);
  const [forceUpdateUrl, setForceUpdateUrl] = useState<string | null>(null);
  const otaSession = useRef(OTA_SESSION_START);
  const otaDone = useRef(false);
  const isChecking = useRef(false);

  const authInitialized = useAuthStore((s) => s.isInitialized);
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const seenIntro = useSettingsStore((s) => s.seen.intro === true);
  const [intro, setIntro] = useState<IntroState>('undecided');

  const dispatchOta = useEffectEvent(async (first: OtaEvent): Promise<void> => {
    let event: OtaEvent | null = first;
    while (event) {
      const step = stepOtaSession(otaSession.current, event);
      otaSession.current = step.session;
      event = null;
      if (step.effect === 'reload') {
        dispatch({ kind: 'reloadStarted' });
        if (!(await ota.applyUpdate())) dispatch({ kind: 'reloadFailed' });
      } else if (step.effect === 'check') {
        await ota.checkAndDownload();
        event = { kind: 'checked', at: readNowOutsideRender(), hasStagedBundle: stageUpdate.hasStaged() };
      }
    }
  });

  useEffect(() => {
    if (otaDone.current) return;
    otaDone.current = true;
    launchGates.start('ota_check');
    launchGates.start('init');
    void launchGates.time('app_config', launchForceUpdateCheck());

    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      dispatch({ kind: 'otaSettled' });
    }, OTA_TIMEOUT_MS);

    (async () => {
      await dispatchOta({ kind: 'launch', at: readNowOutsideRender() });
      if (timedOut) return;
      clearTimeout(timeout);
      dispatch({ kind: 'otaSettled' });
    })();

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        void dispatchOta({ kind: 'leave', at: readNowOutsideRender() });
      }
      if (state === 'active') {
        void dispatchOta({ kind: 'return', at: readNowOutsideRender(), hasStagedBundle: stageUpdate.hasStaged() });
      }
    });

    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (phase !== 'init') return;
    if (error) return;
    if (!isReady || isChecking.current) return;

    isChecking.current = true;
    (async () => {
      const checkStartedAt = Date.now();
      const { required, updateUrl } = await launchForceUpdateCheck();
      bootCheckMs.current = Date.now() - checkStartedAt;
      if (required) setForceUpdateUrl(updateUrl);
      dispatch({ kind: 'bootChecked', forceUpdate: required });
    })();
  }, [phase, isReady, error]);

  if (intro === 'undecided' && phase === 'ready' && authInitialized) {
    setIntro(isAnonymous && !seenIntro ? 'showing' : 'done');
  }

  if (phase === 'forceUpdate') {
    return <ForceUpdateScreen updateUrl={forceUpdateUrl} />;
  }

  if (phase === 'error') {
    // it rolls back only on a crash before first content, so a JS restart from here is safe.
    const updateUrl = cachedUpdateUrl();
    return (
      <View style={styles.container}>
        <ResultSection
          title={t('error.appStart')}
          description={t('error.tryLater')}
          primaryActionProps={{ children: t('common.retry'), onPress: () => void reload() }}
          secondaryActionProps={
            updateUrl ? { children: t('update.goToStore'), onPress: () => void openExternalUrl(updateUrl) } : undefined
          }
          style={styles.result}
        />

        {__DEV__ && error && (
          <Txt typography="t3" color="critical" textAlign="center" style={styles.debug}>
            {error}
          </Txt>
        )}
      </View>
    );
  }

  return (
    <>
      <ScreenViewTracker
        ready={phase === 'ready' && authInitialized && intro !== 'undecided'}
        overlay={intro === 'showing' ? 'intro' : null}
      />
      {intro === 'showing' ? (
        <IntroScreen
          onDone={() => {
            useSettingsStore.getState().markSeen('intro');
            setIntro('done');
          }}
        />
      ) : (
        children
      )}
      {showSplash && (
        <SKKUverseSplash
          isReady={splashLifts(screen)}
          onDismiss={() => dispatch({ kind: 'splashDismissed' })}
          onLogoShown={hideNativeSplash}
        />
      )}
    </>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: color.bg.neutralMuted,
    padding: SdsSpacing.x6,
  },
  result: {
    flexGrow: 0,
  },
  debug: {
    marginTop: SdsSpacing.x4,
  },
}));
