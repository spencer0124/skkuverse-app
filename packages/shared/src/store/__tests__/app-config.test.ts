import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheAppConfigResponse,
  getBridgeOrigins,
  getCachedAppConfig,
  getGameOrigins,
  getMiniAppOrigins,
  resetAppConfigMemo,
} from '../app-config';
import { parseAppConfig } from '../../schema/app-config.schema';

const stored = vi.hoisted(() => new Map<string, string>());

vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: (key: string) => stored.get(key),
    set: (key: string, value: string) => {
      stored.set(key, value);
    },
    remove: (key: string) => stored.delete(key),
  }),
}));

const RESPONSE = {
  ios: { minVersion: '3.0.0', updateUrl: 'https://apps.apple.com/app/id1' },
  android: { minVersion: '3.0.0', updateUrl: 'https://play.google.com/store/apps/details?id=a' },
  webview: { bridgeOrigins: ['https://webview.skkuverse.com'] },
  web: { origin: 'https://skkuverse.com' },
  miniapps: { origins: { 'https://hssc.skkuverse.com': 'hssc' } },
};

const parse = (data: unknown) => parseAppConfig({ meta: { code: 200 }, data });

beforeEach(() => {
  stored.clear();
  resetAppConfigMemo();
});

describe('the app config cache', () => {
  it('reads a cached response exactly as a fresh fetch parses it', () => {
    cacheAppConfigResponse(RESPONSE);
    resetAppConfigMemo();

    const cached = getCachedAppConfig();

    expect(cached).toStrictEqual(parse(RESPONSE));
  });

  it('reads a field from a response an older bundle cached', () => {
    stored.set('app-config:v2', JSON.stringify(RESPONSE));

    const origins = getMiniAppOrigins();

    expect(origins).toStrictEqual({ 'https://hssc.skkuverse.com': 'hssc' });
  });

  it('ignores a parsed copy under the retired key', () => {
    stored.set('app-config:v1', JSON.stringify(parse(RESPONSE)));

    const origins = getBridgeOrigins();

    expect(origins).toStrictEqual([]);
  });

  it('removes the retired key once a response is cached', () => {
    stored.set('app-config:v1', JSON.stringify(parse(RESPONSE)));

    cacheAppConfigResponse(RESPONSE);

    expect(stored.has('app-config:v1')).toBe(false);
    expect(JSON.parse(stored.get('app-config:v2') ?? 'null')).toStrictEqual(RESPONSE);
  });

  it('keeps the last good copy when a response is not an object', () => {
    cacheAppConfigResponse(RESPONSE);

    cacheAppConfigResponse('not a config');
    cacheAppConfigResponse(null);
    resetAppConfigMemo();

    expect(getBridgeOrigins()).toStrictEqual(['https://webview.skkuverse.com']);
    expect(getMiniAppOrigins()).toStrictEqual({ 'https://hssc.skkuverse.com': 'hssc' });
  });

  it('reads the game origins from a cached response', () => {
    cacheAppConfigResponse({ ...RESPONSE, games: { origins: { 'https://apple-game.game.skkuverse.com': 'apple-game' } } });
    resetAppConfigMemo();

    const origins = getGameOrigins();

    expect(origins).toStrictEqual({ 'https://apple-game.game.skkuverse.com': 'apple-game' });
  });

  it('has no game origins from a response cached before the key, or with nothing cached', () => {
    expect(getGameOrigins()).toStrictEqual({});

    stored.set('app-config:v2', JSON.stringify(RESPONSE));
    resetAppConfigMemo();

    expect(getGameOrigins()).toStrictEqual({});
  });
});
