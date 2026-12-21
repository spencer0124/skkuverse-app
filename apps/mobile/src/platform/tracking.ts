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

// a request made the instant the app turns active can be dropped with no dialog.
const FOREGROUND_SETTLE_MS = 500;

let answered: TrackingStatus | null = null;
let inFlight: Promise<TrackingStatus> | null = null;

export function isTrackingAnswered(): boolean {
  return Platform.OS !== 'ios' || answered !== null;
}

function applyMetaTrackingFlag(status: TrackingStatus) {
  if (!needsMetaTrackingFlag(Platform.OS, Platform.Version, status)) return;
  try {
    setAdvertiserTrackingEnabled(true);
  } catch {}
}

async function readStatus(): Promise<TrackingStatus> {
  try {
    const { status } = await getTrackingPermissionsAsync();
    if (status === PermissionStatus.GRANTED) return 'granted';
    if (status === PermissionStatus.DENIED) return 'denied';
  } catch {}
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
  } catch {}
  status = await readStatus();
  syncTrackingStatus(status);
  return status;
}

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
