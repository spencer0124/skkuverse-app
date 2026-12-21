import { expect, test, vi } from 'vitest';
import { HotUpdater } from '@hot-updater/react-native';
import { OTA_TIMEOUT_MS } from './ota.rules';

vi.mock('@hot-updater/react-native', () => ({ HotUpdater: { init: vi.fn() }, insights: () => ({}) }));

test('an update request outlasts the launch bound, so a slow check still finishes', async () => {
  await import('./ota-init');
  const [options] = vi.mocked(HotUpdater.init).mock.calls[0] ?? [];
  expect(options?.requestTimeout).toBeGreaterThan(OTA_TIMEOUT_MS);
});
