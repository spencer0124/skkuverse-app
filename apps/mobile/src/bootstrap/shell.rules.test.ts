import { describe, it, expect } from 'vitest';
import { decideShell, isNativeTabsActive } from './shell.rules';

describe('decideShell', () => {
  it('runs the shared map with no override', () => {
    const shell = decideShell(null);
    expect(shell).toBe('shared-map');
  });

  it('runs whichever shell the local override names', () => {
    expect(decideShell('native-tabs')).toBe('native-tabs');
    expect(decideShell('shared-map')).toBe('shared-map');
  });
});

describe('isNativeTabsActive', () => {
  it.each([
    ['native-tabs', true, true],
    ['native-tabs', false, false],
    ['shared-map', true, false],
    ['shared-map', false, false],
  ] as const)('with the %s shell and glass %s, native tabs are active: %s', (shell, glass, active) => {
    expect(isNativeTabsActive(shell, glass)).toBe(active);
  });
});
