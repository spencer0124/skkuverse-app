import { describe, expect, it, vi } from 'vitest';
import { IS_NATIVE_TABS_ACTIVE, SHELL } from './shell.service';

vi.mock('@skkuverse/sds', () => ({ GLASS_AVAILABLE: true }));

describe('shell.service', () => {
  it('ships the shared-map shell, with no forced override committed', () => {
    expect(SHELL).toBe('shared-map');
    expect(IS_NATIVE_TABS_ACTIVE).toBe(false);
  });
});
