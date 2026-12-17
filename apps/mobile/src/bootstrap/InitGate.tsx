import { useEffect, useRef, useState, type ReactNode } from 'react';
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
import { isFirstLaunch, jsStartedAt, track } from '@/platform/analytics';
import { readNow } from '@/platform/clock';
import { openExternalUrl } from '@/platform/handoff';
import { reload, stageUpdate } from '@/platform/ota';
import { OTA_SESSION_START, OTA_TIMEOUT_MS, stepOtaSession, type OtaEvent } from '@/platform/ota.rules';
import { hideNativeSplash } from '@/platform/splash';
import { cachedUpdateUrl, launchForceUpdateCheck } from './app-config.client';
import { createAppReadyReport } from './app-ready.rules';
import { launchGates } from './launch-gates.service';
import { createOtaDecision } from './ota-decision.rules';
import { waitsForSplashLogo, type LaunchPhase } from './launch-splash.rules';
import { IntroScreen } from '@/features/tour/IntroScreen';
import { SKKUverseSplash } from './SKKUverseSplash';
import { useLaunchStuck } from './useLaunchStuck';
import { ScreenViewTracker } from './ScreenViewTracker';
import { ForceUpdateScreen } from './ForceUpdateScreen';
import { ResultSection, Txt, createThemedStyles } from '@skkuverse/sds';

const reportAppReady = createAppReadyReport(jsStartedAt);

export function InitGate({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const [otaDecision] = useState(createOtaDecision);
  const { isReady, error } = useAppInit(otaDecision.decided);
  const { t } = useT();
  const ota = useOTAUpdate();

  const [phase, setPhase] = useState<LaunchPhase>('ota');
  // WHY: adjusted during render, not in an effect, so the error screen is the very next paint.
  if (phase === 'init' && error) setPhase('error');
  // WHY: the launch phase ends only in a runtime that goes on, by `OTA_TIMEOUT_MS` at the latest, so its end is the decision.
  useEffect(() => {
    if (phase === 'ota') return;
    otaDecision.decide();
    launchGates.end('ota_check');
  }, [phase, otaDecision]);
  useEffect(() => {
    if (isReady) launchGates.end('init');
  }, [isReady]);
  const [showSplash, setShowSplash] = useState(true);
  useLaunchStuck(phase, showSplash);
  // WHY: only Android's native splash draws the logo (its `android` image in app.config.ts); iOS's is the white alone.
  const waitsForLogo = waitsForSplashLogo(phase, showSplash, Platform.OS === 'android');
  // WHY: again when the splash lifts, so a hide the system dropped earlier recovers there.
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
  const [showIntro, setShowIntro] = useState<boolean | null>(null);

  const dispatchOta = async (event: OtaEvent): Promise<void> => {
    const step = stepOtaSession(otaSession.current, event);
    otaSession.current = step.session;
    if (step.effect === 'reload') {
      setShowSplash(true);
      setPhase('ota');
      await ota.applyUpdate();
    } else if (step.effect === 'check') {
      await ota.checkAndDownload();
      await dispatchOta({ kind: 'checked', at: readNow(), hasStagedBundle: stageUpdate.hasStaged() });
    }
  };

  useEffect(() => {
    if (otaDone.current) return;
    otaDone.current = true;
    launchGates.start('ota_check');
    launchGates.start('init');
    void launchGates.time('app_config', launchForceUpdateCheck());

    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      setPhase('init');
    }, OTA_TIMEOUT_MS);

    (async () => {
      await dispatchOta({ kind: 'launch', at: readNow() });
      if (timedOut) return;
      clearTimeout(timeout);
      setPhase('init');
    })();

    return () => clearTimeout(timeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the launch sequence runs once, on mount

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        void dispatchOta({ kind: 'leave', at: readNow() });
      }
      if (state === 'active') {
        void dispatchOta({ kind: 'return', at: readNow(), hasStagedBundle: stageUpdate.hasStaged() });
      }
    });

    return () => sub.remove();
  }, [isReady]); // eslint-disable-line react-hooks/exhaustive-deps -- one AppState listener per readiness change; it reads refs, not render values

  useEffect(() => {
    if (phase !== 'init') return;
    if (error) return;
    if (!isReady || isChecking.current) return;

    isChecking.current = true;
    (async () => {
      const checkStartedAt = Date.now();
      const { required, updateUrl } = await launchForceUpdateCheck();
      bootCheckMs.current = Date.now() - checkStartedAt;
      if (required) {
        setForceUpdateUrl(updateUrl);
        setPhase('forceUpdate');
      } else {
        setPhase('ready');
      }
    })();
  }, [phase, isReady, error]);

  // WHY: waits on `authInitialized`, since `isAnonymous` defaults true until Firebase answers after isReady.
  // WHY: decided once and frozen, so signing in on the intro's last page cannot unmount it mid-flow.
  if (showIntro === null && phase === 'ready' && authInitialized) {
    setShowIntro(isAnonymous && !seenIntro);
  }

  if (phase === 'forceUpdate') {
    return <ForceUpdateScreen updateUrl={forceUpdateUrl} />;
  }

  if (phase === 'error') {
    // QUIRK(hot-updater): it rolls back only on a crash before first content, so a JS restart from here is safe.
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

  // WHY: the intro replaces children, so no screen_view or query fires for a tab nobody has seen; a stashed
  // cold-start deep link is drained when the tree mounts after it.
  return (
    <>
      <ScreenViewTracker
        ready={phase === 'ready' && authInitialized && showIntro !== null}
        overlay={showIntro ? 'intro' : null}
      />
      {showIntro ? (
        <IntroScreen
          onDone={() => {
            useSettingsStore.getState().markSeen('intro');
            setShowIntro(false);
          }}
        />
      ) : (
        children
      )}
      {/* WHY: after the intro and `children`, so the splash layers above both and hands off with no white flash. */}
      {showSplash && (
        <SKKUverseSplash
          isReady={phase === 'ready'}
          onDismiss={() => setShowSplash(false)}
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
  // WHY: its own height rather than RESULT-01's fill, so the debug line sits right under it.
  result: {
    flexGrow: 0,
  },
  debug: {
    marginTop: SdsSpacing.x4,
  },
}));
