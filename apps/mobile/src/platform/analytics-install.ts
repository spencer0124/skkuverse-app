import { Platform } from 'react-native';
import * as Application from 'expo-application';
import { createMMKV } from 'react-native-mmkv';
import { isFirstLaunch, track } from './analytics';
import { installCampaign } from './analytics-install.rules';

const mmkv = createMMKV({ id: 'install-source' });
const SENT_KEY = 'sentAt';

export async function logInstallSource(): Promise<void> {
  if (Platform.OS !== 'android' || mmkv.contains(SENT_KEY)) return;
  const referrer = await Application.getInstallReferrerAsync().catch(() => null);
  if (referrer === null) return;
  mmkv.set(SENT_KEY, Date.now());
  track('install_source', { ...installCampaign(referrer), first_launch: isFirstLaunch() });
}
