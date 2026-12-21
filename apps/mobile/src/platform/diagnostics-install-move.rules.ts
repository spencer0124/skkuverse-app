import type { DiagnosticReport } from './diagnostics.types';

export type AuthStateValue = 'anon' | 'google' | 'signed_out';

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

export function decideInstallMove(stored: string | null, current: string | null): InstallMove {
  if (current === null) return { kind: 'unavailable' };
  if (stored === null) return { kind: 'first_run', identifier: current };
  if (stored === current) return { kind: 'same_device' };
  return { kind: 'moved', identifier: current };
}

export function installMoveReport(move: InstallMove, arrival: InstallArrival): DiagnosticReport | null {
  return move.kind === 'moved' ? { name: 'install_moved', params: arrival } : null;
}
