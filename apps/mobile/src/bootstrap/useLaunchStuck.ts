import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { isFirstLaunch, track } from '@/platform/analytics';
import { readNowOutsideRender } from '@/platform/clock';
import { launchGates } from './launch-gates.service';
import { isBehindSplash } from './launch-stuck.rules';
import { launchStuckWatch } from './launch-stuck.service';
import type { LaunchPhase } from './launch-splash.rules';

export function useLaunchStuck(phase: LaunchPhase, splashUp: boolean): void {
  const phaseNow = useRef(phase);
  useEffect(() => {
    phaseNow.current = phase;
  }, [phase]);

  const behindSplash = splashUp && isBehindSplash(phase);
  useEffect(() => {
    if (!behindSplash) {
      launchStuckWatch.close();
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = (active: boolean) => {
      clearTimeout(timer);
      const now = readNowOutsideRender();
      launchStuckWatch.setActive(now, active);
      const left = launchStuckWatch.msLeft(now);
      if (left !== null) timer = setTimeout(fire, left);
    };
    const fire = () => {
      const params = launchStuckWatch.report({
        now: readNowOutsideRender(),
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
