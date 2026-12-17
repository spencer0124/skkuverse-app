import { AppState, Platform } from 'react-native';
import {
  PermissionStatus,
  getTrackingPermissionsAsync,
  requestTrackingPermissionsAsync,
} from 'expo-tracking-transparency';
import { setAdvertiserTrackingEnabled } from '@react-native-google-mobile-ads/facebook';
import { syncTrackingStatus } from './analytics';
import type { TrackingStatus } from './analytics.types';
import { needsMetaTrackingFlag } from './tracking.rules';

// QUIRK(ios): a request made the instant the app turns active can be dropped with no dialog.
const FOREGROUND_SETTLE_MS = 500;

let answered: TrackingStatus | null = null;
let inFlight: Promise<TrackingStatus> | null = null;

/** WHY: a caller that asks after the answer proceeds at once, with no wait for the read. */
export function isTrackingAnswered(): boolean {
  return Platform.OS !== 'ios' || answered !== null;
}

function applyMetaTrackingFlag(status: TrackingStatus) {
  if (!needsMetaTrackingFlag(Platform.OS, Platform.Version, status)) return;
  try {
    setAdvertiserTrackingEnabled(true);
  } catch {
    // WHY: a build without the Meta module throws here, and the flag must never hold an ad request.
  }
}

async function readStatus(): Promise<TrackingStatus> {
  try {
    const { status } = await getTrackingPermissionsAsync();
    if (status === PermissionStatus.GRANTED) return 'granted';
    if (status === PermissionStatus.DENIED) return 'denied';
  } catch {
    // WHY: a failed read is an unanswered question, so the next ad slot asks again.
  }
  return 'undetermined';
}

function nextActive(): Promise<void> {
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      resolve();
    });
  });
}

async function untilForeground(): Promise<void> {
  do {
    if (AppState.currentState !== 'active') await nextActive();
    await new Promise((resolve) => setTimeout(resolve, FOREGROUND_SETTLE_MS));
  } while (AppState.currentState !== 'active');
}

async function ask(): Promise<TrackingStatus> {
  let status = await readStatus();
  syncTrackingStatus(status);
  if (status !== 'undetermined') return status;

  await untilForeground();
  try {
    await requestTrackingPermissionsAsync();
  } catch {
    // WHY: the read below is the truth; a rejected request leaves the question open.
  }
  status = await readStatus();
  syncTrackingStatus(status);
  return status;
}

/**
 * WHY: iOS only. Resolves once the OS has an answer, or after one attempt that raised no dialog, which
 * the next call repeats. The system shows its dialog once per install, so a repeat request is harmless.
 */
export function settleTracking(): Promise<TrackingStatus> {
  if (answered !== null) return Promise.resolve(answered);
  inFlight ??= ask()
    .then((status) => {
      if (status !== 'undetermined') {
        answered = status;
        applyMetaTrackingFlag(status);
      }
      return status;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
