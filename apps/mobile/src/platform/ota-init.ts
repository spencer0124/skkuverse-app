import { HotUpdater, insights } from '@hot-updater/react-native';
import { OTA_BASE_URL, OTA_CLIENT_API_KEY } from '../../config/constants';

/**
 * EVIDENCE: the 5 s default cut the check off on a 1 to 2 Mbps emulator link; the artifact answer is about 47 KB.
 * WHY: it bounds each JSON request, never the native bundle download, and outlasts the splash's `OTA_TIMEOUT_MS`,
 * so a slow check still stages its bundle for a later reload.
 */
const OTA_REQUEST_TIMEOUT_MS = 20_000;

/**
 * QUIRK(hot-updater): `init` runs at module load, outside every error boundary, and only reports the
 * launch (`notifyAppReady` drives crash rollback); checking and reloading stay manual.
 * WHY: `insights()` feeds the console's release health; no user id is attached (`setUser` is never called).
 */
HotUpdater.init({
  baseURL: OTA_BASE_URL,
  requestHeaders: { 'x-api-key': OTA_CLIENT_API_KEY },
  requestTimeout: OTA_REQUEST_TIMEOUT_MS,
  plugins: [insights()],
});
