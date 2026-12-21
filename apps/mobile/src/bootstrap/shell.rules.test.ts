import { describe, it, expect } from 'vitest';
import { decideShell } from './shell.rules';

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
