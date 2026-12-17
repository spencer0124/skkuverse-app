import { useEffect, useState } from 'react';
import { useLaunchStore } from '@skkuverse/shared';
import { isTrackingAnswered, settleTracking } from '@/platform/tracking';

// WHY: a request iOS never answers must not hold an ad slot shut.
const MAX_WAIT_MS = 30_000;

/**
 * WHY: on iOS the first ad request waits for the App Tracking Transparency answer, so an allowed user's
 * request carries the advertising id. The dialog never shows over the launch splash.
 */
export function useAdsReady(): boolean {
  const splashUp = useLaunchStore((s) => s.splashUp);
  const [ready, setReady] = useState(isTrackingAnswered);

  useEffect(() => {
    if (ready || splashUp) return;
    let live = true;
    const release = () => {
      if (live) setReady(true);
    };
    void settleTracking().then(release);
    const timer = setTimeout(release, MAX_WAIT_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [ready, splashUp]);

  return ready;
}
