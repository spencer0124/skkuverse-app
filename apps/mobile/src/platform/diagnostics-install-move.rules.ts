import type { DiagnosticReport } from './diagnostics.types';

/** WHY: the values the `auth_state` user property already takes, so one word names one state. */
export type AuthStateValue = 'anon' | 'google' | 'signed_out';

/** WHY: read before the launch signs anyone in or registers the device, so it is what the data brought along. */
export type InstallArrival = {
  auth_state: AuthStateValue;
  onboarded: boolean;
  had_device_id: boolean;
};

export type InstallMove =
  | { kind: 'unavailable' }
  | { kind: 'same_device' }
  | { kind: 'first_run'; identifier: string }
  | { kind: 'moved'; identifier: string };

export function authStateOf(user: { isAnonymous: boolean } | null): AuthStateValue {
  if (user === null) return 'signed_out';
  return user.isAnonymous ? 'anon' : 'google';
}

/**
 * WHY: no stored identifier is a first run, never a move: an install from before this code holds none,
 * so it cannot be told from one that arrived.
 */
export function decideInstallMove(stored: string | null, current: string | null): InstallMove {
  if (current === null) return { kind: 'unavailable' };
  if (stored === null) return { kind: 'first_run', identifier: current };
  if (stored === current) return { kind: 'same_device' };
  return { kind: 'moved', identifier: current };
}

export function installMoveReport(move: InstallMove, arrival: InstallArrival): DiagnosticReport | null {
  return move.kind === 'moved' ? { name: 'install_moved', params: arrival } : null;
}
