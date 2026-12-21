import { expect, test, vi } from 'vitest';
import { setAttributes } from '@react-native-firebase/crashlytics';

vi.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => ({}),
  log: vi.fn(),
  recordError: vi.fn(),
  setAttributes: vi.fn(() => Promise.resolve()),
  setUserId: vi.fn(),
}));
vi.mock('./ota', () => ({ releaseContext: () => ({ app_channel: 'beta', ota_id: 'bundle-7' }) }));

test('loading the module tags every later crash with the release that is running', async () => {
  expect(setAttributes).not.toHaveBeenCalled();

  await import('./crashlytics-init');

  expect(setAttributes).toHaveBeenCalledTimes(1);
  expect(vi.mocked(setAttributes).mock.calls[0]?.[1]).toEqual({ app_channel: 'beta', ota_id: 'bundle-7' });
});
