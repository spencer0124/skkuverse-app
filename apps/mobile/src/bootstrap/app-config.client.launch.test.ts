/**
 * The launch asks for `/app/config` at mount and reads the answer once the
 * update check and init are done. Both reads must share one request, and the
 * gate must follow the fresh answer, never a cached pass that came back first.
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { resetMMKV } from '../../test-support/react-native-mmkv';

const network = vi.hoisted(() => ({ requests: 0, answer: (_data: unknown): void => {} }));

vi.mock('@skkuverse/shared', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@skkuverse/shared')>();
  return {
    ...actual,
    safeGet: (_url: string, parse: (envelope: unknown) => unknown) => {
      network.requests += 1;
      return new Promise((resolve) => {
        network.answer = (data) => resolve({ ok: true, data: parse({ meta: { code: 200 }, data }) });
      });
    },
  };
});
vi.mock('expo-application', () => ({ nativeApplicationVersion: '3.6.1' }));

const STORE = 'https://apps.apple.com/app/id1';
const blocking = { ios: { minVersion: '3.6.2', updateUrl: STORE, minOsVersion: '16.4' } };
const passing = { ios: { minVersion: '3.6.0', updateUrl: STORE, minOsVersion: '16.4' } };

beforeEach(() => {
  vi.resetModules();
  resetMMKV();
  network.requests = 0;
});

it('asks as soon as the launch starts it, and the gate waits on that same request', async () => {
  const { launchForceUpdateCheck } = await import('./app-config.client');
  const atMount = launchForceUpdateCheck();
  expect(network.requests).toBe(1);

  const atGate = launchForceUpdateCheck();
  network.answer(passing);

  expect(await atGate).toEqual({ required: false, updateUrl: STORE });
  expect(await atMount).toEqual(await atGate);
  expect(network.requests).toBe(1);
});

it('blocks on the fresh answer, even when the cached config passes', async () => {
  const { cacheAppConfigResponse } = await import('@skkuverse/shared');
  cacheAppConfigResponse(passing);
  const { launchForceUpdateCheck } = await import('./app-config.client');

  const check = launchForceUpdateCheck();
  network.answer(blocking);

  expect((await check).required).toBe(true);
});
