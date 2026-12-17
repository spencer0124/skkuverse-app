/**
 * Whether the data this launch found was written on this phone. The OS's own
 * identifier for the device decides, and a launch that cannot read it decides
 * nothing.
 */
import { describe, expect, it } from 'vitest';
import {
  authStateOf,
  decideInstallMove,
  installMoveReport,
  type InstallArrival,
  type InstallMove,
} from './diagnostics-install-move.rules';

describe('decideInstallMove', () => {
  it.each<[string, string | null, string | null, InstallMove]>([
    ['the first launch of this code', null, 'phone-a', { kind: 'first_run', identifier: 'phone-a' }],
    ['a launch on the same phone', 'phone-a', 'phone-a', { kind: 'same_device' }],
    ['data that came from another phone', 'phone-a', 'phone-b', { kind: 'moved', identifier: 'phone-b' }],
    ['an identifier the OS cannot give yet', 'phone-a', null, { kind: 'unavailable' }],
    ['a first launch with no identifier either', null, null, { kind: 'unavailable' }],
  ])('reads %s', (_case, stored, current, expected) => {
    // Act
    const move = decideInstallMove(stored, current);

    // Assert
    expect(move).toEqual(expected);
  });
});

describe('installMoveReport', () => {
  const arrival: InstallArrival = { auth_state: 'signed_out', onboarded: true, had_device_id: true };

  it('reports a move with the state the data arrived in', () => {
    // Act
    const report = installMoveReport({ kind: 'moved', identifier: 'phone-b' }, arrival);

    // Assert
    expect(report).toEqual({ name: 'install_moved', params: arrival });
  });

  it.each<InstallMove>([
    { kind: 'first_run', identifier: 'phone-a' },
    { kind: 'same_device' },
    { kind: 'unavailable' },
  ])('reports nothing for %o', (move) => {
    // Act
    const report = installMoveReport(move, arrival);

    // Assert
    expect(report).toBeNull();
  });
});

describe('authStateOf', () => {
  it.each([
    ['no user', null, 'signed_out'],
    ['an anonymous user', { isAnonymous: true }, 'anon'],
    ['a Google user', { isAnonymous: false }, 'google'],
  ] as const)('names %s', (_case, user, expected) => {
    // Act
    const state = authStateOf(user);

    // Assert
    expect(state).toBe(expected);
  });
});
