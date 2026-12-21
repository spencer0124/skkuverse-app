import { HotUpdater, insights } from '@hot-updater/react-native';
import { OTA_BASE_URL, OTA_CLIENT_API_KEY } from '../../config/constants';

const OTA_REQUEST_TIMEOUT_MS = 20_000;

HotUpdater.init({
  baseURL: OTA_BASE_URL,
  requestHeaders: { 'x-api-key': OTA_CLIENT_API_KEY },
  requestTimeout: OTA_REQUEST_TIMEOUT_MS,
  plugins: [insights()],
});
