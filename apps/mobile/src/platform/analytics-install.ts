import { Platform } from 'react-native';
import * as Application from 'expo-application';
import { createMMKV } from 'react-native-mmkv';
import { isFirstLaunch, track } from './analytics';
import { installCampaign } from './analytics-install.rules';

/** WHY: backups are off, so a reinstall starts this store empty and counts as a new install. */
const mmkv = createMMKV({ id: 'install-source' });
const SENT_KEY = 'sentAt';

/** WHY: marked only after Google Play answers, so a launch it could not answer asks again on the next one. */
export async function logInstallSource(): Promise<void> {
  if (Platform.OS !== 'android' || mmkv.contains(SENT_KEY)) return;
  const referrer = await Application.getInstallReferrerAsync().catch(() => null);
  if (referrer === null) return;
  mmkv.set(SENT_KEY, Date.now());
  track('install_source', { ...installCampaign(referrer), first_launch: isFirstLaunch() });
}
