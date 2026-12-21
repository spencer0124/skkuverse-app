import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { baseUrl?: string } | undefined;

const baseUrl = extra?.baseUrl?.trim();

if (!baseUrl) {
  throw new Error(
    '`extra.baseUrl` is missing from the Expo config. app.config.ts always ' +
      'writes it — resolveBaseUrl() returns PROD_API_URL from ' +
      'apps/mobile/config/constants.js — so reaching this line means the ' +
      'bundle is running against a manifest produced before that was true: ' +
      'an OTA update published on the production/1.0.0 or production/3.5.0 ' +
      'runtime channel, or a binary built from a broken config. There is no ' +
      'fallback host by design: a silent default let builds talk to the ' +
      'wrong API host unnoticed for months.',
  );
}

export const ApiConfig = {
  baseUrl,
} as const;
