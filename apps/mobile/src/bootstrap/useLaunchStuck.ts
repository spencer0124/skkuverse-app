import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { isFirstLaunch, jsStartedAt, track } from '@/platform/analytics';
import { readNow } from '@/platform/clock';
import { launchGates } from './launch-gates.service';
import { createLaunchStuckWatch, isBehindSplash } from './launch-stuck.rules';
import type { LaunchPhase } from './launch-splash.rules';

const watch = createLaunchStuckWatch(jsStartedAt, AppState.currentState === 'active');

/** SEE: docs/explanation/analytics.md ("What is sent") */
export function useLaunchStuck(phase: LaunchPhase, splashUp: boolean): void {
  const phaseNow = useRef(phase);
  useEffect(() => {
    phaseNow.current = phase;
  }, [phase]);

  const behindSplash = splashUp && isBehindSplash(phase);
  useEffect(() => {
    if (!behindSplash) {
      watch.close();
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = (active: boolean) => {
      clearTimeout(timer);
      const now = readNow();
      watch.setActive(now, active);
      const left = watch.msLeft(now);
      if (left !== null) timer = setTimeout(fire, left);
    };
    const fire = () => {
      const params = watch.report({
        now: readNow(),
        phase: phaseNow.current,
        spans: launchGates.spans(),
        firstLaunch: isFirstLaunch(),
      });
      if (params) track('launch_stuck', params);
      else sync(AppState.currentState === 'active');
    };

    sync(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (state) => sync(state === 'active'));
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [behindSplash]);
}
