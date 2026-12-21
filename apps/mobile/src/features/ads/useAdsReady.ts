import { useEffect, useState } from 'react';
import { useLaunchStore } from '@skkuverse/shared';
import { isTrackingAnswered, settleTracking } from '@/platform/tracking';

const MAX_WAIT_MS = 30_000;

export function useAdsReady(wanted = true): boolean {
  const splashUp = useLaunchStore((s) => s.splashUp);
  const [ready, setReady] = useState(isTrackingAnswered);

  useEffect(() => {
    if (!wanted || ready || splashUp) return;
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
  }, [wanted, ready, splashUp]);

  return ready;
}
