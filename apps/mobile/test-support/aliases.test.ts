import { describe, expect, it } from 'vitest';
import { createMMKV } from 'react-native-mmkv';
import { parseWebMessage } from '@skkuverse/bridge';
import { normalizeWebUrl } from '@/features/web/web-url.rules';

describe('vitest in apps/mobile', () => {
  it('resolves @/ to src', () => {
    const result = normalizeWebUrl('http://example.com');

    expect(result).toEqual({ url: 'https://example.com', isWeb: true });
  });

  it('resolves @skkuverse/<package> to its src', () => {
    const message = parseWebMessage('not json');

    expect(message).toBeNull();
  });

  it('serves react-native-mmkv from memory', () => {
    const store = createMMKV({ id: 'aliases-test' });

    store.set('k', 'v');

    expect(store.getString('k')).toBe('v');
  });
});
