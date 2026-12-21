import { Platform } from 'react-native';
import * as Application from 'expo-application';
import {
  safeGet,
  ApiEndpoints,
  cacheAppConfigResponse,
  getCachedAppConfig,
  type ApiEnvelope,
  API_TIMEOUT_MS,
} from '@skkuverse/shared';
import { isForceUpdateRequired } from './force-update.rules';

export interface ForceUpdateResult {
  required: boolean;
  updateUrl: string | null;
}

const platformKey = (): 'ios' | 'android' => (Platform.OS === 'ios' ? 'ios' : 'android');

export function cachedUpdateUrl(): string | null {
  return getCachedAppConfig()?.[platformKey()].updateUrl ?? null;
}

async function refreshAppConfig(): Promise<void> {
  const result = await safeGet(
    ApiEndpoints.appConfig(),
    (envelope: ApiEnvelope<unknown>) => envelope.data,
    { timeout: API_TIMEOUT_MS.boot },
  );
  if (result.ok) cacheAppConfigResponse(result.data);
}

function forceUpdateFromCache(): ForceUpdateResult {
  const cached = getCachedAppConfig();
  if (!cached) return { required: false, updateUrl: null };

  const platform = platformKey();
  const config = cached[platform];
  return {
    required: isForceUpdateRequired({
      platform,
      osVersion: String(Platform.Version),
      appVersion: Application.nativeApplicationVersion ?? '0.0.0',
      minVersion: config.minVersion,
      minOsVersion: config.minOsVersion,
    }),
    updateUrl: config.updateUrl,
  };
}

export async function checkForceUpdate(): Promise<ForceUpdateResult> {
  await refreshAppConfig();
  return forceUpdateFromCache();
}

let launchCheck: Promise<ForceUpdateResult> | null = null;

export function launchForceUpdateCheck(): Promise<ForceUpdateResult> {
  launchCheck ??= checkForceUpdate();
  return launchCheck;
}
