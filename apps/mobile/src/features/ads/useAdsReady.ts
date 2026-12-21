import { useEffect, useState } from 'react';
import { useLaunchStore } from '@skkuverse/shared';
import { isTrackingAnswered, settleTracking } from '@/platform/tracking';

const TRACKING_ANSWER_TIMEOUT_MS = 30_000;

export function useAdsReady(mayPromptTracking = true): boolean {
  const splashUp = useLaunchStore((s) => s.splashUp);
  const [trackingSettled, setTrackingSettled] = useState(isTrackingAnswered);

  useEffect(() => {
    if (!mayPromptTracking || trackingSettled || splashUp) return;
    let live = true;
    const settle = () => {
      if (live) setTrackingSettled(true);
    };
    void settleTracking().then(settle);
    const timer = setTimeout(settle, TRACKING_ANSWER_TIMEOUT_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [mayPromptTracking, trackingSettled, splashUp]);

  return trackingSettled;
}
