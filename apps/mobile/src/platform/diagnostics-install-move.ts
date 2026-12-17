import { Platform } from 'react-native';
import * as Application from 'expo-application';
import { getAuth } from '@react-native-firebase/auth';
import { createMMKV } from 'react-native-mmkv';
import { useNotificationStore, useSettingsStore } from '@skkuverse/shared';
import { logHandledError } from './crashlytics';
import {
  authStateOf,
  decideInstallMove,
  installMoveReport,
  type InstallArrival,
} from './diagnostics-install-move.rules';
import type { DiagnosticSource } from './diagnostics.types';

/**
 * WHY: a store of its own beside the device id's, in the same folder, so whatever carries the device id to
 * another phone carries this too.
 */
const mmkv = createMMKV({ id: 'install-move' });
const IDENTIFIER_KEY = 'device_identifier';

let arrival: InstallArrival | null = null;

/**
 * QUIRK(ios): `identifierForVendor` is nil after a restart until the first unlock, and Android's id can be
 * empty; both mean "ask again next launch", not a new device.
 */
async function readDeviceIdentifier(): Promise<string | null> {
  if (Platform.OS === 'ios') return (await Application.getIosIdForVendorAsync()) || null;
  return Application.getAndroidId() || null;
}

/** SEE: docs/explanation/diagnostics.md ("What an install move says") */
export const installMove: DiagnosticSource = {
  name: 'install-move',
  maxPerRun: 1,
  atLaunch() {
    arrival = {
      auth_state: authStateOf(getAuth().currentUser),
      onboarded: useSettingsStore.getState().onboardingCompleted,
      had_device_id: useNotificationStore.getState().deviceId !== null,
    };
  },
  start({ emit }) {
    const arrived = arrival;
    if (arrived === null) return 'unavailable';
    readDeviceIdentifier()
      .then((current) => {
        const move = decideInstallMove(mmkv.getString(IDENTIFIER_KEY) ?? null, current);
        // WHY: stored before the report, so a crash in between loses one report instead of sending it on every launch.
        if (move.kind === 'first_run' || move.kind === 'moved') mmkv.set(IDENTIFIER_KEY, move.identifier);
        const report = installMoveReport(move, arrived);
        if (report) emit(() => [report]);
      })
      .catch((error) => logHandledError('diagnostics/install-move', error));
    return 'started';
  },
};
