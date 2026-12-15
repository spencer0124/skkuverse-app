import { expect, test, vi } from 'vitest';
import { HotUpdater } from '@hot-updater/react-native';
import { OTA_TIMEOUT_MS } from './ota.rules';

vi.mock('@hot-updater/react-native', () => ({ HotUpdater: { init: vi.fn() }, insights: () => ({}) }));

// hot-updater aborts each update request at 5 s unless told otherwise, which a
// slow link never beats. The splash bound caps the wait instead, and a check
// that answers later stages its bundle for the next safe reload.
test('an update request outlasts the launch bound, so a slow check still finishes', async () => {
  // Act
  await import('./ota-init');
  // Assert
  const [options] = vi.mocked(HotUpdater.init).mock.calls[0] ?? [];
  expect(options?.requestTimeout).toBeGreaterThan(OTA_TIMEOUT_MS);
});
